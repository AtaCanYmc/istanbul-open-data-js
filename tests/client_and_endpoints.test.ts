import { afterEach, describe, expect, it, vi } from "vitest";
import {
    AbortError,
    ApiError,
    IstanbulAPI,
    IstanbulClient,
    IstanbulError,
    NetworkError,
    ValidationError,
    createMockClient,
    createObjectValidator,
} from "../src/index.js";

function makeResponse(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
    const textBody = typeof body === "string" ? body : JSON.stringify(body);
    return {
        ok: status >= 200 && status < 300,
        status,
        headers: new Headers(headers),
        json: vi.fn().mockImplementation(async () => (typeof body === "string" ? JSON.parse(body) : body)),
        text: vi.fn().mockResolvedValue(textBody),
    } as unknown as Response;
}

describe("IstanbulClient Kenar Durumları ve Regresyonlar", () => {
    afterEach(() => {
        vi.unstubAllGlobals();
        vi.restoreAllMocks();
    });

    it("mevcut query string içeren yollara ek parametreleri & ile birleştirir ve timeoutMs=0 ile zaman aşımını kapatır", async () => {
        const fetchMock = vi.fn().mockResolvedValue(makeResponse({ ok: true }));
        const client = new IstanbulClient({ fetch: fetchMock, timeoutMs: 50 });

        await client.get("ispark/Park?existing=1", { b: 2, a: 1, ignored: undefined, nil: null }, { timeoutMs: 0 });
        expect(fetchMock).toHaveBeenCalledWith("https://api.ibb.gov.tr/ispark/Park?existing=1&a=1&b=2");
    });

    it("fetchRaw ağ hatalarını NetworkError, iptalleri AbortError olarak sarmalar ve IstanbulError'ı korur", async () => {
        const networkClient = new IstanbulClient({
            fetch: vi.fn().mockRejectedValue(new TypeError("socket hang up")),
        });
        await expect(networkClient.fetchRaw("https://api.ibb.gov.tr/test")).rejects.toBeInstanceOf(NetworkError);

        const abortClient = new IstanbulClient({
            fetch: vi.fn().mockRejectedValue(Object.assign(new Error("aborted"), { name: "AbortError" })),
        });
        await expect(abortClient.fetchRaw("https://api.ibb.gov.tr/test")).rejects.toBeInstanceOf(AbortError);

        const customErr = new IstanbulError("özel hata", { code: "CUSTOM" });
        const passthroughClient = new IstanbulClient({
            fetch: vi.fn().mockRejectedValue(customErr),
        });
        await expect(passthroughClient.fetchRaw("https://api.ibb.gov.tr/test")).rejects.toBe(customErr);
    });

    it("URL-encoded traversal, ters eğik çizgi ve bozuk yüzde kodlamasını reddeder", async () => {
        const client = new IstanbulClient({ fetch: vi.fn() });
        await expect(client.get("%2e%2e/secret")).rejects.toThrow("Geçersiz veya güvensiz");
        await expect(client.get("foo\\..\\bar")).rejects.toThrow("Geçersiz veya güvensiz");
        await expect(client.get("%E0%A4%A")).rejects.toThrow("Geçersiz veya güvensiz");
    });

    it("postSOAP parametre sırasından bağımsız önbellek anahtarı kullanır ve HTTP hatalarını ApiError olarak fırlatır", async () => {
        const soapXml =
            '<soap:Envelope><soap:Body><GetHat_jsonResult>[{"SHATKODU":"500T"}]</GetHat_jsonResult></soap:Body></soap:Envelope>';
        const fetchMock = vi
            .fn()
            .mockResolvedValueOnce(makeResponse(soapXml))
            .mockResolvedValueOnce(makeResponse("Server Error", 502));

        const client = new IstanbulClient({ fetch: fetchMock, cache: { defaultTtlMs: 60_000, maxItems: 10 } });

        const first = await client.postSOAP("iett/test.asmx", "GetHat_json", { a: "1", b: "2", skip: undefined });
        const second = await client.postSOAP("iett/test.asmx", "GetHat_json", { b: "2", a: "1" });

        expect(first).toEqual(second);
        expect(fetchMock).toHaveBeenCalledTimes(1);

        await expect(client.postSOAP("iett/test.asmx", "GetHat_json", { a: "9" })).rejects.toBeInstanceOf(ApiError);
    });

    it("getCKAN sıralı parametrelerle önbellekler, nesne parametreleri JSON'lar ve CKAN hatalarını işler", async () => {
        const fetchMock = vi
            .fn()
            .mockResolvedValueOnce(makeResponse({ success: true, result: { total: 1 } }))
            .mockResolvedValueOnce(makeResponse({ success: false, error: { message: "Bulunamadı" } }))
            .mockResolvedValueOnce(makeResponse("not-json"))
            .mockResolvedValueOnce(makeResponse("fail", 503, { "retry-after": "2" }))
            .mockRejectedValueOnce(new Error("dns failed"));

        const client = new IstanbulClient({ fetch: fetchMock, cache: true });

        const r1 = await client.getCKAN("datastore_search", { b: 2, a: { x: 1 }, skip: null });
        const r2 = await client.getCKAN("datastore_search", { a: { x: 1 }, b: 2 });
        expect(r1).toEqual({ total: 1 });
        expect(r2).toEqual({ total: 1 });
        expect(fetchMock).toHaveBeenCalledTimes(1);

        await expect(client.getCKAN("package_show", { id: "missing" })).rejects.toThrow("CKAN Hatası: Bulunamadı");
        await expect(client.getCKAN("package_show", { id: "bad-json" })).rejects.toThrow("CKAN Hatası:");
        await expect(client.getCKAN("package_show", { id: "http-503" })).rejects.toMatchObject({
            status: 503,
            retryAfterMs: 2000,
        });
        await expect(client.getCKAN("package_show", { id: "net-err" })).rejects.toBeInstanceOf(NetworkError);
    });

    it("tarayıcı ortamında browserTransport modlarını (fetch, jsonp, fetch-first) uygular", async () => {
        const win: Record<string, unknown> = {};
        const doc = {
            head: {
                appendChild: vi.fn((script: { src: string; parentNode?: unknown }) => {
                    const cbName = new URL(script.src).searchParams.get("callback")!;
                    (win[cbName] as (d: unknown) => void)({ success: true, result: ["from-jsonp"] });
                }),
            },
            createElement: vi.fn(() => ({ src: "", async: false, onload: null, onerror: null, parentNode: null })),
        };
        vi.stubGlobal("window", win);
        vi.stubGlobal("document", doc);

        const fetchMock = vi
            .fn()
            .mockRejectedValueOnce(new Error("CORS blocked"))
            .mockResolvedValueOnce(makeResponse({ success: false }, 404));

        const fetchFirstClient = new IstanbulClient({ fetch: fetchMock, browserTransport: "fetch-first" });
        const fallbackResult = await fetchFirstClient.getCKAN<string[]>("package_list");
        expect(fallbackResult).toEqual(["from-jsonp"]);

        await expect(fetchFirstClient.getCKAN("package_list", { offset: 1 })).rejects.toBeInstanceOf(ApiError);

        const jsonpClient = new IstanbulClient({ browserTransport: "jsonp" });
        const jsonpRes = await jsonpClient.getCKAN<string[]>("package_list");
        expect(jsonpRes).toEqual(["from-jsonp"]);
    });

    it("getCKANDump boş resourceId'yi reddeder ve HTTP hatasını ApiError olarak fırlatır", async () => {
        const fetchMock = vi.fn().mockResolvedValue(makeResponse("error", 500));
        const client = new IstanbulClient({ fetch: fetchMock });

        await expect(client.getCKANDump("   ")).rejects.toBeInstanceOf(ValidationError);
        await expect(client.getCKANDump("res-1")).rejects.toBeInstanceOf(ApiError);
    });

    it("getCSV ayırıcı ve parse seçeneklerine göre önbellek anahtarını izole eder", async () => {
        const fetchMock = vi
            .fn()
            .mockResolvedValueOnce(makeResponse("ID;AD\n01;Kadıköy"))
            .mockResolvedValueOnce(makeResponse("ID;AD\n01;Kadıköy"))
            .mockResolvedValueOnce(makeResponse("ID,AD\n01,Kadıköy"))
            .mockResolvedValueOnce(makeResponse("err", 404));

        const client = new IstanbulClient({ fetch: fetchMock, cache: true });

        const asNumber = await client.getCSV("https://data.ibb.gov.tr/test.csv", ";");
        const asString = await client.getCSV("https://data.ibb.gov.tr/test.csv", ";", {
            parseNumbers: false,
        });
        const commaDelim = await client.getCSV("https://data.ibb.gov.tr/test.csv", ",");

        expect(asNumber).toEqual([{ ID: 1, AD: "Kadıköy" }]);
        expect(asString).toEqual([{ ID: "01", AD: "Kadıköy" }]);
        expect(commaDelim).toEqual([{ ID: 1, AD: "Kadıköy" }]);
        expect(fetchMock).toHaveBeenCalledTimes(3);

        await expect(client.getCSV("https://data.ibb.gov.tr/missing.csv")).rejects.toBeInstanceOf(ApiError);
    });

    it("global responseValidator tüm yanıtlara uygulanır", async () => {
        const { client } = createMockClient([{ match: "test", response: { json: { wrong: true } } }], {
            responseValidator: createObjectValidator({ expected: { type: "string" } }),
        });

        await expect(client.get("test")).rejects.toBeInstanceOf(ValidationError);
    });
});

describe("CKAN, CKANQueryBuilder ve İETT Endpoint Modülleri", () => {
    it("CKAN tüm yardımcı metotları doğru aksiyon ve parametrelerle çağırır", async () => {
        const { fetch, calls } = createMockClient([
            { match: "package_search", response: { json: { success: true, result: { count: 0, results: [] } } } },
            { match: "package_show", response: { json: { success: true, result: { id: "p1", name: "n1" } } } },
            { match: "package_list", response: { json: { success: true, result: ["a", "b"] } } },
            {
                match: "datastore_search",
                response: { json: { success: true, result: { resource_id: "r1", records: [], total: 0 } } },
            },
            { match: "datastore/dump/r1", response: { json: { records: [{ id: 1 }] } } },
            { match: "organization_list", response: { json: { success: true, result: ["ibb"] } } },
            { match: "group_list", response: { json: { success: true, result: ["ulasim"] } } },
            { match: "tag_list", response: { json: { success: true, result: ["metro"] } } },
        ]);

        const api = new IstanbulAPI({ fetch });

        await api.ckan.searchPackages({ fq: "tags:metro", rows: 5 });
        await api.ckan.searchPackages(undefined, { rows: 3 });
        await api.ckan.searchPackages("iski", { rows: 2 });
        expect((await api.ckan.getPackage("p1")).name).toBe("n1");
        expect(await api.ckan.listPackages()).toEqual(["a", "b"]);
        await api.ckan.searchDatastore("r1", { fields: ["_id", "AD"], limit: 5 });
        expect(await api.ckan.dumpDatastore("r1")).toEqual({ records: [{ id: 1 }] });
        expect(await api.ckan.listOrganizations()).toEqual(["ibb"]);
        expect(await api.ckan.listGroups()).toEqual(["ulasim"]);
        expect(await api.ckan.listTags()).toEqual(["metro"]);
        expect(await api.ckan.listTags({ query: "met" })).toEqual(["metro"]);

        const dsCall = calls.find((c) => c.url.includes("datastore_search"));
        expect(dsCall?.url).toContain("fields=_id%2CAD");
        const tagCall = calls.find((c) => c.url.includes("tag_list?query=met"));
        expect(tagCall).toBeTruthy();
    });

    it("CKANQueryBuilder akıcı metotları, toParams izolasyonu ve fetchAll sayfalama çalışır", async () => {
        const all = [{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }, { id: 5 }];
        const { fetch } = createMockClient([
            {
                match: "datastore_search",
                response: (url) => {
                    const sp = new URL(url).searchParams;
                    const offset = Number(sp.get("offset") ?? 0);
                    const limit = Number(sp.get("limit") ?? 100);
                    return {
                        json: {
                            success: true,
                            result: {
                                resource_id: "r1",
                                total: all.length,
                                records: all.slice(offset, offset + limit),
                            },
                        },
                    };
                },
            },
        ]);

        const api = new IstanbulAPI({ fetch });
        const qb = api.ckan
            .query<{ id: number }>("r1")
            .where("ILCE", "KADIKÖY")
            .filter("YIL", 2026)
            .whereAll({ AKTIF: true })
            .search("metro")
            .sort("id", "desc")
            .fields(["id", "ILCE"])
            .page(2, 10)
            .offset(0)
            .limit(2);

        const params = qb.toParams();
        expect(params).toEqual({
            resource_id: "r1",
            limit: 2,
            offset: 0,
            q: "metro",
            filters: { ILCE: "KADIKÖY", YIL: 2026, AKTIF: true },
            sort: "id desc",
            fields: ["id", "ILCE"],
        });

        // toParams mutasyonu builder'ı etkilememeli
        params.filters!.MUTATED = true;
        (params.fields as string[]).push("EXTRA");
        expect(qb.toParams().filters).not.toHaveProperty("MUTATED");
        expect(qb.toParams().fields).toEqual(["id", "ILCE"]);

        const single = await qb.execute();
        expect(single.records).toEqual([{ id: 1 }, { id: 2 }]);

        const fetched = await qb.fetchAll({ batchSize: 2, maxRecords: 3 });
        expect(fetched).toEqual([{ id: 1 }, { id: 2 }, { id: 3 }]);

        const zero = await qb.fetchAll({ maxRecords: 0 });
        expect(zero).toEqual([]);

        // page <= 0 ve pageSize <= 0 güvenli sınırlandırılmalı
        const safePage = api.ckan.query("r1").page(-3, 0).toParams();
        expect(safePage.limit).toBe(1);
        expect(safePage.offset).toBe(0);
    });

    it("İETT tüm SOAP endpoint metotlarını doğru servis ve aksiyonlarla çağırır", async () => {
        const makeSoap = (method: string, payload: unknown) =>
            `<soap:Envelope><soap:Body><${method}Result>${JSON.stringify(payload)}</${method}Result></soap:Body></soap:Envelope>`;

        const { fetch, calls } = createMockClient([
            {
                match: "HatDurakGuzergah.asmx",
                response: (_url, init) => {
                    const action = String((init?.headers as Record<string, string>)?.SOAPAction ?? "");
                    if (action.includes("GetDurak_json")) {
                        return { text: makeSoap("GetDurak_json", [{ SDURAKKODU: 1001, SDURAKADI: "Taksim" }]) };
                    }
                    return { text: makeSoap("GetHat_json", [{ SHATKODU: "500T", SHATADI: "Tuzla-Cevizlibağ" }]) };
                },
            },
            {
                match: "SeferGerceklesme.asmx",
                response: (_url, init) => {
                    const action = String((init?.headers as Record<string, string>)?.SOAPAction ?? "");
                    if (action.includes("GetHatOtoKonum_json")) {
                        return { text: makeSoap("GetHatOtoKonum_json", [{ kapino: "B-10", hatkodu: "500T" }]) };
                    }
                    return { text: makeSoap("GetFiloAracKonum_json", [{ kapino: "A-01" }]) };
                },
            },
            {
                match: "PlanlananSeferSaati.asmx",
                response: { text: makeSoap("GetPlanlananSeferSaati_json", [{ SHATKODU: "500T", DT: "08:00" }]) },
            },
            {
                match: "Duyurular.asmx",
                response: { text: makeSoap("GetDuyurular_json", [{ HATKODU: "500T", MESAJ: "Test" }]) },
            },
        ]);

        const api = new IstanbulAPI({ fetch });

        expect((await api.iett.getDuraklar())[0].SDURAKKODU).toBe(1001);
        expect((await api.iett.getDuraklar("1001"))[0].SDURAKADI).toBe("Taksim");
        expect((await api.iett.getHatlar())[0].SHATKODU).toBe("500T");
        expect((await api.iett.getHatlar("500T"))[0].SHATKODU).toBe("500T");
        expect((await api.iett.getFiloAracKonumlari())[0].kapino).toBe("A-01");
        expect((await api.iett.getHatOtobusKonumlari("500T"))[0].kapino).toBe("B-10");
        expect((await api.iett.getPlanlananSeferSaatleri("500T"))[0].DT).toBe("08:00");
        expect((await api.iett.getDuyurular())[0].MESAJ).toBe("Test");
        expect(calls).toHaveLength(8);
    });
});
