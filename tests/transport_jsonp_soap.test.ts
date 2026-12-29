import { afterEach, describe, expect, it, vi } from "vitest";
import { AbortError, IstanbulError, NetworkError, TimeoutError, ValidationError } from "../src/common/errors/index.js";
import { createJsonpCallbackName, fetchJsonpSafe } from "../src/common/transport/jsonp.js";
import { buildSoapEnvelope, extractSoapJsonResult } from "../src/common/transport/soap.js";

interface FakeScript {
    src: string;
    async: boolean;
    onload: (() => void) | null;
    onerror: (() => void) | null;
    parentNode: { removeChild: ReturnType<typeof vi.fn> } | null;
}

function setupFakeBrowser(onAppend: (script: FakeScript, win: Record<string, unknown>) => void) {
    const win: Record<string, unknown> = {};
    const removeChild = vi.fn((node: FakeScript) => {
        node.parentNode = null;
    });
    const head = {
        appendChild: vi.fn((script: FakeScript) => {
            script.parentNode = { removeChild };
            onAppend(script, win);
        }),
    };
    const doc = {
        head,
        createElement: vi.fn((): FakeScript => ({
            src: "",
            async: false,
            onload: null,
            onerror: null,
            parentNode: null,
        })),
    };

    vi.stubGlobal("window", win);
    vi.stubGlobal("document", doc);
    return { win, doc, head, removeChild };
}

describe("JSONP Transport (createJsonpCallbackName & fetchJsonpSafe)", () => {
    afterEach(() => {
        vi.unstubAllGlobals();
        vi.restoreAllMocks();
        vi.useRealTimers();
    });

    it("createJsonpCallbackName geçerli JS tanımlayıcıları üretir ve özel karakterleri temizler", () => {
        const defaultName = createJsonpCallbackName();
        expect(defaultName).toMatch(/^__istanbul_jsonp_\d+_\d+_[a-z0-9]+$/);

        const sanitized = createJsonpCallbackName("123-bad.prefix!");
        expect(sanitized).toMatch(/^_123_bad_prefix_+/);

        const emptyPrefix = createJsonpCallbackName("");
        expect(emptyPrefix).toMatch(/^__istanbul_jsonp_/);
    });

    it("önceden iptal edilmiş AbortSignal ile hemen AbortError fırlatır", async () => {
        const controller = new AbortController();
        controller.abort("cancelled");
        await expect(
            fetchJsonpSafe("https://data.ibb.gov.tr/api", { signal: controller.signal }),
        ).rejects.toBeInstanceOf(AbortError);
    });

    it("DOM ortamı yoksa NetworkError fırlatır", async () => {
        await expect(fetchJsonpSafe("https://data.ibb.gov.tr/api")).rejects.toBeInstanceOf(NetworkError);
    });

    it("geçersiz URL veya desteklenmeyen protokolde ValidationError fırlatır", async () => {
        setupFakeBrowser(() => {});
        await expect(fetchJsonpSafe("not-a-valid-url")).rejects.toBeInstanceOf(ValidationError);
        await expect(fetchJsonpSafe("javascript:alert(1)")).rejects.toBeInstanceOf(ValidationError);
        await expect(fetchJsonpSafe("ftp://data.ibb.gov.tr/file")).rejects.toBeInstanceOf(ValidationError);
    });

    it("DOM kapsayıcısı yoksa NetworkError fırlatır", async () => {
        vi.stubGlobal("window", {});
        vi.stubGlobal("document", { createElement: vi.fn(), head: null, body: null, documentElement: null });
        await expect(fetchJsonpSafe("https://data.ibb.gov.tr/api")).rejects.toBeInstanceOf(NetworkError);
    });

    it("başarılı JSONP çağrısında veriyi döndürür ve script + callback temizliğini yapar", async () => {
        const { win, removeChild } = setupFakeBrowser((script, w) => {
            const cbName = new URL(script.src).searchParams.get("callback")!;
            expect(cbName).toBeTruthy();
            expect(script.async).toBe(true);
            (w[cbName] as (data: unknown) => void)({ success: true, result: [1, 2, 3] });
        });

        const data = await fetchJsonpSafe<{ success: boolean; result: number[] }>(
            "https://data.ibb.gov.tr/api/3/action/package_list",
        );

        expect(data).toEqual({ success: true, result: [1, 2, 3] });
        expect(removeChild).toHaveBeenCalledTimes(1);
        expect(Object.keys(win)).toHaveLength(0);
    });

    it("JSONP callback undefined döndürürse ValidationError fırlatır", async () => {
        setupFakeBrowser((script, w) => {
            const cbName = new URL(script.src).searchParams.get("cb")!;
            (w[cbName] as (data: unknown) => void)(undefined);
        });

        await expect(fetchJsonpSafe("https://data.ibb.gov.tr/api", { callbackParam: "cb" })).rejects.toBeInstanceOf(
            ValidationError,
        );
    });

    it("script.onerror tetiklenirse NetworkError fırlatır", async () => {
        setupFakeBrowser((script) => {
            script.onerror?.();
        });

        await expect(fetchJsonpSafe("https://data.ibb.gov.tr/api")).rejects.toBeInstanceOf(NetworkError);
    });

    it("script.onload çağrılır ama callback hiç çalışmazsa ValidationError fırlatır", async () => {
        setupFakeBrowser((script) => {
            script.onload?.();
        });

        await expect(fetchJsonpSafe("https://data.ibb.gov.tr/api")).rejects.toBeInstanceOf(ValidationError);
    });

    it("zaman aşımı dolduğunda TimeoutError fırlatır", async () => {
        vi.useFakeTimers();
        setupFakeBrowser(() => {});

        const promise = fetchJsonpSafe("https://data.ibb.gov.tr/api", { timeoutMs: 50 });
        vi.advanceTimersByTime(60);

        await expect(promise).rejects.toBeInstanceOf(TimeoutError);
    });

    it("bekleme sırasında AbortSignal tetiklenirse AbortError fırlatır", async () => {
        setupFakeBrowser(() => {});
        const controller = new AbortController();

        const promise = fetchJsonpSafe("https://data.ibb.gov.tr/api", { signal: controller.signal, timeoutMs: 0 });
        controller.abort();

        await expect(promise).rejects.toBeInstanceOf(AbortError);
    });
});

describe("SOAP Transport (buildSoapEnvelope & extractSoapJsonResult)", () => {
    it("XML özel karakterlerini kaçırır ve null/undefined parametreleri atlar", () => {
        const xml = buildSoapEnvelope(
            "GetHat_json",
            { HatKodu: `500T & <"1'>`, Bos: undefined, NullVal: null, Sayi: 42 },
            "http://example.org/ns",
        );

        expect(xml).toContain('xmlns="http://example.org/ns"');
        expect(xml).toContain("<HatKodu>500T &amp; &lt;&quot;1&apos;&gt;</HatKodu>");
        expect(xml).toContain("<Sayi>42</Sayi>");
        expect(xml).not.toContain("Bos");
        expect(xml).not.toContain("NullVal");
    });

    it("namespace önekli sonuç etiketlerini ve XML entity kaçışlarını çözer", () => {
        const xml = `<soap:Envelope><soap:Body><tns:GetHat_jsonResult>[{&quot;ad&quot;:&quot;A &amp; B &lt;1&gt; &apos;x&apos;&quot;}]</tns:GetHat_jsonResult></soap:Body></soap:Envelope>`;
        const parsed = extractSoapJsonResult<{ ad: string }[]>(xml, "GetHat_json");
        expect(parsed).toEqual([{ ad: "A & B <1> 'x'" }]);
    });

    it("boş ve kendi kendini kapatan Result etiketlerinde boş dizi döndürür", () => {
        const emptyTag = "<soap:Body><GetHat_jsonResult>   </GetHat_jsonResult></soap:Body>";
        const selfClosing = "<soap:Body><GetHat_jsonResult /></soap:Body>";
        const selfClosingNs = '<soap:Body><ns:GetHat_jsonResult xsi:nil="true"/></soap:Body>';

        expect(extractSoapJsonResult(emptyTag, "GetHat_json")).toEqual([]);
        expect(extractSoapJsonResult(selfClosing, "GetHat_json")).toEqual([]);
        expect(extractSoapJsonResult(selfClosingNs, "GetHat_json")).toEqual([]);
    });

    it("eksik Result etiketi, bozuk JSON veya geçersiz metot adında IstanbulError fırlatır", () => {
        expect(() => extractSoapJsonResult("<soap:Body></soap:Body>", "GetHat_json")).toThrow(IstanbulError);
        expect(() =>
            extractSoapJsonResult(
                "<soap:Body><GetHat_jsonResult>{broken</GetHat_jsonResult></soap:Body>",
                "GetHat_json",
            ),
        ).toThrow("SOAP JSON ayrıştırma hatası");
        expect(() => extractSoapJsonResult("<soap:Body/>", "Bad.*Method")).toThrow("Geçersiz SOAP metot adı");
    });
});
