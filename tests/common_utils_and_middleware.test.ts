import { afterEach, describe, expect, it, vi } from "vitest";
import {
    AbortError,
    ApiError,
    IstanbulAPI,
    IstanbulClient,
    MemoryCache,
    NetworkError,
    TimeoutError,
    ValidationError,
    assertArray,
    assertObject,
    calculateBackoff,
    checkApiHealth,
    checkEndpointHealth,
    coerceCsvCell,
    collectPages,
    createArrayValidator,
    createMockClient,
    createObjectValidator,
    detectSchemaDrift,
    executeWithRetry,
    extractCoordinates,
    isAbortError,
    isPlainObject,
    isRetryableError,
    normalizeCoordinate,
    paginateDatastore,
    paginatePackages,
    parseCsvLine,
    parseCsvRecords,
    parseCsvRow,
    parseRetryAfter,
    streamCSVRows,
    toGeoJSON,
    toGeoJSONFeature,
} from "../src/index.js";

describe("Retry Middleware ve Hata Sınıfları", () => {
    afterEach(() => {
        vi.useRealTimers();
        vi.restoreAllMocks();
    });

    it("ApiError 4xx, 5xx ve diğer durum kodlarını doğru sınıflandırır", () => {
        const e400 = new ApiError("bad", { status: 400 });
        expect(e400.code).toBe("HTTP_CLIENT_ERROR");
        expect(e400.isClientError).toBe(true);
        expect(e400.isServerError).toBe(false);
        expect(e400.retryable).toBe(false);

        const e429 = new ApiError("rate", { status: 429, retryAfterMs: 1000 });
        expect(e429.retryable).toBe(true);
        expect(e429.retryAfterMs).toBe(1000);

        const e500 = new ApiError("srv", { status: 500 });
        expect(e500.code).toBe("HTTP_SERVER_ERROR");
        expect(e500.isServerError).toBe(true);
        expect(e500.retryable).toBe(true);

        const e302 = new ApiError("redir", { status: 302, retryable: false });
        expect(e302.code).toBe("API_ERROR");
        expect(e302.retryable).toBe(false);
    });

    it("isAbortError tüm iptal hatası biçimlerini tanır", () => {
        expect(isAbortError(null)).toBe(false);
        expect(isAbortError("abort")).toBe(false);
        expect(isAbortError(new AbortError())).toBe(true);
        expect(isAbortError({ name: "AbortError" })).toBe(true);
        expect(isAbortError({ code: "ABORTED" })).toBe(true);
        expect(isAbortError({ code: "ABORT_ERR" })).toBe(true);
        expect(isAbortError(new Error("other"))).toBe(false);
    });

    it("parseRetryAfter geçersiz, geçmiş tarih ve aşırı büyük sayıları güvenli işler", () => {
        expect(parseRetryAfter(null)).toBeUndefined();
        expect(parseRetryAfter(undefined)).toBeUndefined();
        expect(parseRetryAfter("   ")).toBeUndefined();
        expect(parseRetryAfter("12.34")).toBeUndefined();
        expect(parseRetryAfter("9999999999999999999999")).toBeUndefined();

        const now = Date.UTC(2026, 11, 29, 12, 0, 0);
        const past = new Date(now - 5000).toUTCString();
        expect(parseRetryAfter(past, now)).toBe(0);
    });

    it("calculateBackoff üstel artışı, tavanı ve jitter modunu doğru hesaplar", () => {
        expect(calculateBackoff(1, { baseDelayMs: 100, maxDelayMs: 500, jitter: false })).toBe(100);
        expect(calculateBackoff(2, { baseDelayMs: 100, maxDelayMs: 500, jitter: false })).toBe(200);
        expect(calculateBackoff(4, { baseDelayMs: 100, maxDelayMs: 500, jitter: false })).toBe(500);

        vi.spyOn(Math, "random").mockReturnValue(0.5);
        expect(calculateBackoff(2, { baseDelayMs: 100, maxDelayMs: 500, jitter: true })).toBe(100);
    });

    it("isRetryableError gerçek geçici hataları tanır ama sayısal alt dizilerde yanlış pozitif üretmez", () => {
        const codes = [408, 429, 500, 502, 503, 504];
        expect(isRetryableError(null, codes)).toBe(false);
        expect(isRetryableError(new AbortError(), codes)).toBe(false);
        expect(isRetryableError(new ValidationError("bad"), codes)).toBe(false);
        expect(isRetryableError(new TimeoutError(100), codes)).toBe(true);
        expect(isRetryableError(new NetworkError("down"), codes)).toBe(true);
        expect(isRetryableError({ status: 503 }, codes)).toBe(true);
        expect(isRetryableError({ status: 400 }, codes)).toBe(false);
        expect(isRetryableError(new Error("HTTP 503 Service Unavailable"), codes)).toBe(true);
        expect(isRetryableError(new Error("Park 5001 bulunamadı"), codes)).toBe(false);
        expect(isRetryableError(new Error("ECONNRESET by peer"), codes)).toBe(true);
        expect(isRetryableError(new Error("unexpected business error"), codes)).toBe(false);
    });

    it("executeWithRetry iptal, retries=0, Retry-After tavanı ve tükenen denemeleri yönetir", async () => {
        const preAborted = new AbortController();
        preAborted.abort();
        await expect(executeWithRetry(async () => 1, true, preAborted.signal)).rejects.toBeInstanceOf(AbortError);

        expect(await executeWithRetry(async () => "ok", false)).toBe("ok");
        expect(await executeWithRetry(async () => "ok", { retries: 0 })).toBe("ok");

        // Retry-After tavanı (maxRetryAfterMs: 10) ile yeniden deneme
        let count = 0;
        const result = await executeWithRetry(
            async () => {
                count += 1;
                if (count === 1) {
                    throw new ApiError("rate", { status: 429, retryAfterMs: 60_000 });
                }
                return "done";
            },
            { retries: 2, maxRetryAfterMs: 10, jitter: false },
        );
        expect(result).toBe("done");
        expect(count).toBe(2);

        // Bekleme sırasında iptal
        const ctrl = new AbortController();
        setTimeout(() => ctrl.abort(), 15);
        await expect(
            executeWithRetry(
                async () => {
                    throw new NetworkError("temp");
                },
                { retries: 3, baseDelayMs: 200, maxDelayMs: 200, jitter: false },
                ctrl.signal,
            ),
        ).rejects.toBeInstanceOf(AbortError);
    });
});

describe("MemoryCache ve MockClient", () => {
    afterEach(() => {
        vi.useRealTimers();
    });

    it("MemoryCache TTL sona ermesi, has, delete, clear ve geçersiz seçenekleri işler", () => {
        vi.useFakeTimers();
        const cache = new MemoryCache({ defaultTtlMs: -10, maxItems: Number.NaN });
        cache.set("k1", "v1", 50);
        expect(cache.has("k1")).toBe(true);
        expect(cache.size()).toBe(1);

        vi.advanceTimersByTime(60);
        expect(cache.has("k1")).toBe(false);
        expect(cache.size()).toBe(0);

        cache.set("k2", "v2");
        expect(cache.delete("k2")).toBe(true);
        expect(cache.delete("k2")).toBe(false);
        cache.set("k3", "v3");
        cache.clear();
        expect(cache.size()).toBe(0);
    });

    it("createMockClient RegExp, fonksiyon eşleştirici, hata fırlatma ve resetCalls destekler", async () => {
        const { client, calls, resetCalls } = createMockClient([
            { match: /regex-test/, response: { json: { matched: "regex" } } },
            { match: (url) => url.endsWith("/fn"), response: { text: "plain" } },
            { match: "boom", response: { error: new Error("net boom") } },
        ]);

        expect(await client.get("regex-test")).toEqual({ matched: "regex" });
        const fnRes = await client.fetchRaw("https://api.ibb.gov.tr/fn");
        expect(await fnRes.text()).toBe("plain");
        await expect(client.get("boom")).rejects.toBeInstanceOf(NetworkError);
        await expect(client.get("unmatched")).rejects.toMatchObject({ status: 404 });

        expect(calls).toHaveLength(4);
        resetCalls();
        expect(calls).toHaveLength(0);
    });
});

describe("CSV, GeoJSON ve Validation Yardımcıları", () => {
    it("CSV ayrıştırıcı tırnak kaçışı, stringColumns, boş girdi ve aşırı sayıları işler", () => {
        expect(parseCsvLine('"a""b"; c \r', ";")).toEqual(['a"b', "c"]);
        expect(coerceCsvCell("42", { parseNumbers: false })).toBe("42");
        expect(coerceCsvCell("1e999")).toBe("1e999");
        expect(coerceCsvCell("")).toBe("");

        const row = parseCsvRow<{ KOD: string; ADET: number }>("007;ignored;15", ["KOD", "", "ADET"], ";", {
            stringColumns: ["KOD"],
        });
        expect(row).toEqual({ KOD: "007", ADET: 15 });

        expect(parseCsvRecords("   \n\r\n  ")).toEqual([]);
        expect(parseCsvRecords("\nA;B\n\n1;2\n")).toEqual([{ A: 1, B: 2 }]);
    });

    it("GeoJSON tüm koordinat formatlarını, aralık dışı değerleri ve fallback önceliğini destekler", () => {
        expect(normalizeCoordinate(null)).toBeNull();
        expect(normalizeCoordinate(Number.NaN)).toBeNull();
        expect(normalizeCoordinate("41,05")).toBe(41.05);
        expect(normalizeCoordinate("abc")).toBeNull();
        expect(normalizeCoordinate(true)).toBeNull();

        expect(extractCoordinates(null)).toBeNull();
        expect(extractCoordinates({ BOYLAM: "29,1", ENLEM: "41,1" })).toEqual([29.1, 41.1]);
        expect(extractCoordinates({ boylam: 29.2, enlem: 41.2 })).toEqual([29.2, 41.2]);
        expect(extractCoordinates({ Boylam: 29.3, Enlem: 41.3 })).toEqual([29.3, 41.3]);
        expect(extractCoordinates({ latitude: 41.4, longitude: 29.4 })).toEqual([29.4, 41.4]);
        expect(extractCoordinates({ lat: 41.5, lon: 29.5 })).toEqual([29.5, 41.5]);
        expect(extractCoordinates({ LATITUDE: 41.6, LONGITUDE: 29.6 })).toEqual([29.6, 41.6]);
        expect(extractCoordinates({ XKOORDINATI: 29.7, YKOORDINATI: 41.7 })).toEqual([29.7, 41.7]);
        expect(extractCoordinates({ location: "POINT (29.8 41.8)" })).toEqual([29.8, 41.8]);
        expect(extractCoordinates({ lat: 99, lng: 29 })).toBeNull();
        expect(extractCoordinates({ Location: "POINT (200 41)" })).toBeNull();

        // Null ENLEM/BOYLAM varsa Location WKT'ye düşmeli (regresyon)
        expect(extractCoordinates({ ENLEM: null, BOYLAM: null, Location: "POINT (29.05 41.05)" })).toEqual([
            29.05, 41.05,
        ]);

        expect(toGeoJSONFeature({ lat: 41, lng: 29 })).toMatchObject({
            type: "Feature",
            geometry: { type: "Point", coordinates: [29, 41] },
        });
        expect(toGeoJSON({ records: [{ id: "r1", lat: 41, lng: 29 }] }).features).toHaveLength(1);
        expect(toGeoJSON({ Data: [{ Id: 2, lat: 41, lng: 29 }] }).features).toHaveLength(1);
        expect(toGeoJSON("invalid").features).toEqual([]);
    });

    it("Validation yardımcıları tüm tipleri, optional/nullable kurallarını ve dizi öğelerini doğrular", () => {
        expect(isPlainObject({})).toBe(true);
        expect(isPlainObject([])).toBe(false);
        expect(() => assertObject("str")).toThrow(ValidationError);
        expect(() => assertArray({})).toThrow(ValidationError);

        const validator = createObjectValidator({
            str: { type: "string" },
            num: { type: "number" },
            bool: { type: "boolean" },
            arr: { type: "array" },
            obj: { type: "object" },
            opt: { type: "string", optional: true },
            nul: { type: ["string", "number"], nullable: true },
        });

        expect(validator({ str: "a", num: 1, bool: true, arr: [], obj: {}, nul: null })).toEqual({
            str: "a",
            num: 1,
            bool: true,
            arr: [],
            obj: {},
            nul: null,
        });

        expect(() => validator({ str: 123, num: Number.NaN, bool: "no", arr: {}, obj: [], nul: true })).toThrow(
            ValidationError,
        );

        expect(() => validator({ str: "a", num: null })).toThrow(ValidationError);

        const arrValidator = createArrayValidator({ id: { type: "number" } });
        expect(() => arrValidator(["not-an-object", { id: "bad" }])).toThrow(ValidationError);
    });
});

describe("Pagination, Streaming (ReadableStream) ve HealthCheck", () => {
    it("paginatePackages, paginateDatastore ve collectPages sınır durumlarını doğru işler", async () => {
        const { client } = createMockClient([
            {
                match: "package_search",
                response: () => ({
                    json: {
                        success: true,
                        result: { count: 10, results: [{ name: "p1" }, { name: "p2" }, { name: "p3" }] },
                    },
                }),
            },
            {
                match: "datastore_search",
                response: () => ({
                    json: {
                        success: true,
                        result: { resource_id: "r1", total: 10, records: [{ id: 1 }, { id: 2 }, { id: 3 }] },
                    },
                }),
            },
        ]);

        // maxPages ve maxItems kısıtları (sunucu fazlasını dönse bile)
        const pkgs = await collectPages(paginatePackages(client, "q", { pageSize: 2, maxItems: 2, maxPages: 1 }));
        expect(pkgs).toHaveLength(2);

        const recs = await collectPages(paginateDatastore(client, "r1", { pageSize: 2, maxPages: 1, maxItems: 2 }));
        expect(recs).toHaveLength(2);

        // collectPages maxItems=0
        const zero = await collectPages(paginateDatastore(client, "r1", { pageSize: 2 }), 0);
        expect(zero).toEqual([]);
    });

    it("streamCSVRows gerçek ReadableStream parçalarını, BOM'u, maxRows=0'ı, hataları ve iptali işler", async () => {
        const encoder = new TextEncoder();
        const makeStreamResponse = (chunks: string[], status = 200) => {
            const body = new ReadableStream<Uint8Array>({
                start(controller) {
                    for (const chunk of chunks) {
                        controller.enqueue(encoder.encode(chunk));
                    }
                    controller.close();
                },
            });
            return { ok: status >= 200 && status < 300, status, headers: new Headers(), body } as unknown as Response;
        };

        const fetchMock = vi
            .fn()
            .mockResolvedValueOnce(makeStreamResponse(["\uFEFFILCE;ADET\r\nKad", "ıköy;10\n\nBeşiktaş;20"]))
            .mockResolvedValueOnce(makeStreamResponse(["ILCE;ADET\nA;1\nB;2\nC;3"]))
            .mockResolvedValueOnce(makeStreamResponse([], 500));

        const client = new IstanbulClient({ fetch: fetchMock });

        // maxRows: 0 -> hiçbir fetch yapmadan boş döner
        const zeroRows: unknown[] = [];
        for await (const r of streamCSVRows(client, "https://data.ibb.gov.tr/a.csv", { maxRows: 0 })) {
            zeroRows.push(r);
        }
        expect(zeroRows).toEqual([]);
        expect(fetchMock).toHaveBeenCalledTimes(0);

        // Parçalanmış ReadableStream + son satır \n olmadan
        const rows: unknown[] = [];
        for await (const r of streamCSVRows(client, "https://data.ibb.gov.tr/a.csv")) {
            rows.push(r);
        }
        expect(rows).toEqual([
            { ILCE: "Kadıköy", ADET: 10 },
            { ILCE: "Beşiktaş", ADET: 20 },
        ]);

        // maxRows akış ortasında durdurur
        const limited: unknown[] = [];
        for await (const r of streamCSVRows(client, "https://data.ibb.gov.tr/b.csv", { maxRows: 1 })) {
            limited.push(r);
        }
        expect(limited).toEqual([{ ILCE: "A", ADET: 1 }]);

        // HTTP 500 -> ApiError
        await expect(streamCSVRows(client, "https://data.ibb.gov.tr/err.csv").next()).rejects.toBeInstanceOf(ApiError);
    });

    it("detectSchemaDrift ve checkEndpointHealth kenar durumlarını doğru raporlar", async () => {
        expect(detectSchemaDrift([], [])).toEqual({ missingFields: [], unexpectedFields: [] });
        expect(detectSchemaDrift("primitive", ["a"])).toEqual({ missingFields: [], unexpectedFields: [] });
        expect(detectSchemaDrift({ Data: [] }, ["Data"])).toEqual({ missingFields: [], unexpectedFields: [] });
        expect(detectSchemaDrift({ records: [{ a: 1 }] }, ["a", "b"])).toEqual({
            missingFields: ["b"],
            unexpectedFields: [],
        });

        const { fetch } = createMockClient([
            { match: "TrafficIndex", response: { delayMs: 25, json: { TI: 10, TI_An: 10, TI_Av: 10 } } },
            { match: "ispark/Park", response: { status: 503, json: {} } },
        ]);
        const api = new IstanbulAPI({ fetch });

        const slowRes = await checkEndpointHealth(
            api,
            {
                name: "slow-traffic",
                run: (a, opts) => a.trafik.getTrafikIndeksi(opts),
                slowThresholdMs: 5,
            },
            { timeoutMs: 500 },
        );
        expect(slowRes.status).toBe("degraded");

        const nonErrorRes = await checkEndpointHealth(api, {
            name: "string-throw",
            run: async () => {
                throw "raw string error";
            },
        });
        expect(nonErrorRes.status).toBe("unhealthy");
        expect(nonErrorRes.errorCode).toBe("ERROR");
        expect(nonErrorRes.errorMessage).toBe("raw string error");

        const mixed = await checkApiHealth(api, [
            { name: "ok", run: async () => [{ a: 1 }] },
            { name: "fail", run: (a, opts) => a.ispark.getParklar(opts) },
        ]);
        expect(mixed.overallStatus).toBe("degraded");
        expect(mixed.healthy).toBe(1);
        expect(mixed.unhealthy).toBe(1);
    });
});
