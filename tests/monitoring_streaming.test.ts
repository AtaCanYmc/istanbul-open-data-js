import { describe, expect, it } from "vitest";
import {
    IstanbulAPI,
    checkApiHealth,
    collectPages,
    createMockClient,
    detectSchemaDrift,
    paginateDatastore,
    paginatePackages,
    streamCSVRows,
    streamDatastoreNDJSON,
} from "../src/index.js";

describe("Sağlık Kontrolü, Sayfalama ve Akış (Monitoring & Streaming)", () => {
    it("tüm problar sağlıklıysa overallStatus healthy döner", async () => {
        const { fetch } = createMockClient([
            {
                match: "ispark/Park",
                response: {
                    json: [
                        {
                            parkID: 1,
                            parkName: "Taksim",
                            lat: "41.03",
                            lng: "28.98",
                            capacity: 100,
                            emptyCapacity: 20,
                            district: "BEYOĞLU",
                        },
                    ],
                },
            },
            { match: "TrafficIndex", response: { json: { TI: 45, TI_An: 40, TI_Av: 48 } } },
            { match: "GetLines", response: { json: { Success: true, Error: null, Data: [{ Id: 1, Name: "M2" }] } } },
            {
                match: "GetAQIStations",
                response: { json: [{ Id: "1", Name: "Maslak", Location: "POINT (29.02 41.10)" }] },
            },
            { match: "package_list", response: { json: { success: true, result: ["pkg-1", "pkg-2"] } } },
        ]);

        const api = new IstanbulAPI({ fetch });
        const report = await checkApiHealth(api);

        expect(report.overallStatus).toBe("healthy");
        expect(report.healthy).toBe(5);
        expect(report.degraded).toBe(0);
        expect(report.unhealthy).toBe(0);
    });

    it("şema kayması tespit edildiğinde probu degraded olarak işaretler", async () => {
        const drift = detectSchemaDrift([{ parkID: 1, extraField: true }], ["parkID", "parkName"]);
        expect(drift.missingFields).toEqual(["parkName"]);
        expect(drift.unexpectedFields).toEqual(["extraField"]);

        const { fetch } = createMockClient([
            { match: "TrafficIndex", response: { json: { TI: 45 } } }, // TI_An ve TI_Av eksik
        ]);
        const api = new IstanbulAPI({ fetch });
        const report = await checkApiHealth(api, [
            {
                name: "trafik.getTrafikIndeksi",
                run: (a, opts) => a.trafik.getTrafikIndeksi(opts),
                expectedFields: ["TI", "TI_An", "TI_Av"],
            },
        ]);

        expect(report.overallStatus).toBe("degraded");
        expect(report.results[0].missingFields).toEqual(["TI_An", "TI_Av"]);
    });

    it("tüm problar hata verirse overallStatus unhealthy döner", async () => {
        const { fetch } = createMockClient([{ match: "TrafficIndex", response: { status: 500, json: {} } }]);
        const api = new IstanbulAPI({ fetch });
        const report = await checkApiHealth(api, [
            { name: "trafik", run: (a, opts) => a.trafik.getTrafikIndeksi(opts) },
        ]);

        expect(report.overallStatus).toBe("unhealthy");
        expect(report.results[0].httpStatus).toBe(500);
    });

    it("paginatePackages ve paginateDatastore çok sayfalı sonuçları toplar", async () => {
        const { client } = createMockClient([
            {
                match: "package_search",
                response: (url) => {
                    const start = Number(new URL(url).searchParams.get("start") ?? 0);
                    const all = [{ name: "a" }, { name: "b" }, { name: "c" }];
                    return { json: { success: true, result: { count: 3, results: all.slice(start, start + 2) } } };
                },
            },
            {
                match: "datastore_search",
                response: (url) => {
                    const offset = Number(new URL(url).searchParams.get("offset") ?? 0);
                    const all = [{ _id: 1 }, { _id: 2 }, { _id: 3 }];
                    return {
                        json: {
                            success: true,
                            result: { resource_id: "r1", total: 3, records: all.slice(offset, offset + 2) },
                        },
                    };
                },
            },
        ]);

        const pkgs = await collectPages(paginatePackages(client, "iski", { pageSize: 2 }));
        const records = await collectPages(paginateDatastore(client, "r1", { pageSize: 2 }));
        const ndjson: string[] = [];
        for await (const line of streamDatastoreNDJSON(client, "r1", { pageSize: 2, maxItems: 2 })) {
            ndjson.push(line);
        }

        expect(pkgs.map((p) => p.name)).toEqual(["a", "b", "c"]);
        expect(records).toEqual([{ _id: 1 }, { _id: 2 }, { _id: 3 }]);
        expect(ndjson).toEqual(['{"_id":1}', '{"_id":2}']);
    });

    it("streamCSVRows metin ve ReadableStream kaynaklarını satır satır okur", async () => {
        const { client } = createMockClient([
            { match: "data.csv", response: { text: "ILCE;ADET\nKadıköy;10\nBeşiktaş;20\nÜsküdar;30" } },
        ]);

        const rows: Record<string, string | number>[] = [];
        for await (const row of streamCSVRows(client, "https://data.ibb.gov.tr/data.csv", { maxRows: 2 })) {
            rows.push(row);
        }

        expect(rows).toEqual([
            { ILCE: "Kadıköy", ADET: 10 },
            { ILCE: "Beşiktaş", ADET: 20 },
        ]);
    });
});
