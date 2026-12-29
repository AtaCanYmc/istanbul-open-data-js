import { describe, expect, it, vi } from "vitest";
import {
    AbortError,
    ApiError,
    CacheProvider,
    IstanbulAPI,
    IstanbulClient,
    MemoryCache,
    TimeoutError,
    ValidationError,
    createArrayValidator,
    createMockClient,
    createObjectValidator,
    parseRetryAfter,
} from "../src/index.js";

describe("P0 Güvenilirlik (Timeout, Abort, Retry, Cache, Validation, Observability)", () => {
    it("zaman aşımı aşıldığında TimeoutError fırlatır", async () => {
        const { client } = createMockClient([{ match: "ispark/Park", response: { delayMs: 200, json: [] } }], {
            timeoutMs: 30,
        });

        await expect(client.get("ispark/Park")).rejects.toBeInstanceOf(TimeoutError);
    });

    it("AbortSignal tetiklendiğinde AbortError fırlatır", async () => {
        const { client } = createMockClient([{ match: "ispark/Park", response: { delayMs: 200, json: [] } }]);
        const controller = new AbortController();
        setTimeout(() => controller.abort(), 15);

        await expect(client.get("ispark/Park", undefined, { signal: controller.signal })).rejects.toBeInstanceOf(
            AbortError,
        );
    });

    it("önceden iptal edilmiş AbortSignal ile fetch çağrısı yapmaz", async () => {
        const { client, calls } = createMockClient([{ match: "ispark/Park", response: { json: [] } }]);
        const controller = new AbortController();
        controller.abort();

        await expect(client.get("ispark/Park", undefined, { signal: controller.signal })).rejects.toBeInstanceOf(
            AbortError,
        );
        expect(calls).toHaveLength(0);
    });

    it("503 hatalarında yeniden dener ve başarıda sonucu döndürür", async () => {
        let attempt = 0;
        const { client } = createMockClient(
            [
                {
                    match: "tkmservices",
                    response: () => {
                        attempt += 1;
                        if (attempt < 3) {
                            return { status: 503, headers: { "retry-after": "0" }, json: { error: "busy" } };
                        }
                        return { status: 200, json: { TI: 55, TI_An: 50, TI_Av: 60 } };
                    },
                },
            ],
            { retry: { retries: 3, baseDelayMs: 5, maxDelayMs: 10, jitter: false } },
        );

        const data = await client.get("tkmservices/api/TrafficData/v1/TrafficIndex_Sc1_Cont");
        expect(data.TI).toBe(55);
        expect(attempt).toBe(3);
    });

    it("404 istemci hatalarını yeniden denemez ve ApiError fırlatır", async () => {
        const { client, calls } = createMockClient(
            [{ match: "ispark/Park", response: { status: 404, json: { error: "not found" } } }],
            { retry: { retries: 3, baseDelayMs: 5, jitter: false } },
        );

        await expect(client.get("ispark/Park")).rejects.toBeInstanceOf(ApiError);
        expect(calls).toHaveLength(1);
    });

    it("parseRetryAfter delta-seconds ve HTTP-date başlıklarını doğru hesaplar", () => {
        expect(parseRetryAfter("5")).toBe(5000);
        expect(parseRetryAfter("0")).toBe(0);
        expect(parseRetryAfter("-3")).toBeUndefined();
        expect(parseRetryAfter("invalid")).toBeUndefined();

        const now = Date.UTC(2026, 11, 29, 12, 0, 0);
        const target = new Date(now + 12_000).toUTCString();
        expect(parseRetryAfter(target, now)).toBe(12_000);
    });

    it("cache modlarını (default, no-cache, reload) ve özel CacheProvider'ı destekler", async () => {
        const store = new Map<string, unknown>();
        const customCache: CacheProvider = {
            get: (k) => store.get(k) as any,
            set: (k, v) => {
                store.set(k, v);
            },
            delete: (k) => store.delete(k),
            clear: () => store.clear(),
        };

        let counter = 0;
        const { client } = createMockClient(
            [{ match: "tkmservices", response: () => ({ json: { TI: ++counter, TI_An: 1, TI_Av: 1 } }) }],
            { cache: customCache },
        );

        const r1 = await client.get("tkmservices/x");
        const r2 = await client.get("tkmservices/x");
        const r3 = await client.get("tkmservices/x", undefined, { cache: "no-cache" });
        const r4 = await client.get("tkmservices/x", undefined, { cache: "reload" });
        const r5 = await client.get("tkmservices/x");

        expect(r1.TI).toBe(1);
        expect(r2.TI).toBe(1);
        expect(r3.TI).toBe(2);
        expect(r4.TI).toBe(3);
        expect(r5.TI).toBe(3);
    });

    it("MemoryCache FIFO tahliye ve TTL süresini uygular", () => {
        const cache = new MemoryCache({ maxItems: 2, defaultTtlMs: 1000 });
        cache.set("a", 1);
        cache.set("b", 2);
        cache.set("c", 3);

        expect(cache.get("a")).toBeUndefined();
        expect(cache.get("b")).toBe(2);
        expect(cache.get("c")).toBe(3);
        expect(cache.size()).toBe(2);
    });

    it("çalışma zamanı şema doğrulayıcıları hatalı yanıtlarda ValidationError fırlatır", async () => {
        const trafficValidator = createObjectValidator({
            TI: { type: "number" },
            TI_An: { type: "number" },
            TI_Av: { type: "number" },
        });
        const parkValidator = createArrayValidator({
            parkID: { type: "number" },
            parkName: { type: "string" },
        });

        const { client } = createMockClient([
            { match: "bad-traffic", response: { json: { TI: "not-a-number" } } },
            { match: "good-parks", response: { json: [{ parkID: 1, parkName: "Taksim" }] } },
        ]);

        await expect(client.get("bad-traffic", undefined, { validate: trafficValidator })).rejects.toBeInstanceOf(
            ValidationError,
        );
        const parks = await client.get("good-parks", undefined, { validate: parkValidator });
        expect(parks).toHaveLength(1);
    });

    it("logger ve interceptors yaşam döngüsü olaylarını çağırır", async () => {
        const events: string[] = [];
        const logger = {
            debug: vi.fn(),
            info: vi.fn(),
            error: vi.fn(),
        };

        const { fetch } = createMockClient([
            { match: "TrafficIndex", response: { json: { TI: 30, TI_An: 28, TI_Av: 32 } } },
            { match: "Park", response: { status: 500, json: { error: "fail" } } },
        ]);

        const api = new IstanbulAPI({
            fetch,
            cache: true,
            logger,
            interceptors: {
                onRequest: (ctx) => {
                    events.push(`req:${ctx.operation}`);
                },
                onResponse: (ctx) => {
                    events.push(`res:${ctx.fromCache ? "cache" : "net"}`);
                },
                onError: () => {
                    events.push("err");
                },
            },
        });

        await api.trafik.getTrafikIndeksi();
        await api.trafik.getTrafikIndeksi();
        await expect(api.ispark.getParklar()).rejects.toBeInstanceOf(ApiError);

        expect(events).toEqual(["req:get", "res:net", "req:get", "res:cache", "req:get", "err"]);
        expect(logger.info).toHaveBeenCalledTimes(1);
        expect(logger.error).toHaveBeenCalledTimes(1);
    });

    it("IstanbulClient string constructor ile geriye dönük uyumlu çalışır", () => {
        const client = new IstanbulClient("https://custom.example/");
        expect(client.cache).toBeUndefined();
    });
});
