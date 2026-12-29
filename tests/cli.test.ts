import { afterEach, describe, expect, it, vi } from "vitest";
import { CLI_EXIT_CODES, createProgram, formatCsv } from "../src/cli/index.js";
import { createMockClient } from "../src/index.js";

describe("istanbul-cli Komutları", () => {
    afterEach(() => {
        vi.restoreAllMocks();
        process.exitCode = undefined;
    });

    it("trafik ve ispark komutlarını JSON/CSV/NDJSON formatlarında çalıştırır", async () => {
        const logs: string[] = [];
        vi.spyOn(console, "log").mockImplementation((msg?: unknown) => {
            logs.push(String(msg ?? ""));
        });

        const { client } = createMockClient([
            { match: "TrafficIndex", response: { json: { TI: 48, TI_An: 44, TI_Av: 51 } } },
            {
                match: "ispark/Park",
                response: {
                    json: [
                        {
                            parkID: 10,
                            parkName: "Kadıköy Otoparkı",
                            district: "KADIKÖY",
                            capacity: 200,
                            emptyCapacity: 50,
                            isOpen: 1,
                        },
                        {
                            parkID: 20,
                            parkName: "Beşiktaş Otoparkı",
                            district: "BEŞİKTAŞ",
                            capacity: 100,
                            emptyCapacity: 10,
                            isOpen: 1,
                        },
                    ],
                },
            },
        ]);

        const program = createProgram(() => client);
        await program.parseAsync(["node", "istanbul-cli", "--compact", "trafik", "--format", "json"]);
        await program.parseAsync(["node", "istanbul-cli", "ispark", "--district", "Kadıköy", "--format", "ndjson"]);

        expect(logs[0]).toBe('{"TI":48,"TI_An":44,"TI_Av":51}');
        expect(JSON.parse(logs[1]).parkID).toBe(10);
    });

    it("search, stats ve health komutlarını çalıştırır", async () => {
        const logs: string[] = [];
        vi.spyOn(console, "log").mockImplementation((msg?: unknown) => {
            logs.push(String(msg ?? ""));
        });

        const { client } = createMockClient([
            {
                match: "package_search",
                response: {
                    json: {
                        success: true,
                        result: { count: 1, results: [{ id: "1", name: "iski", title: "İSKİ", num_resources: 2 }] },
                    },
                },
            },
            {
                match: "datastore_search",
                response: {
                    json: {
                        success: true,
                        result: {
                            total: 2,
                            fields: [{ id: "ILCE", type: "text" }],
                            records: [{ ILCE: "KADIKÖY" }, { ILCE: "KADIKÖY" }],
                        },
                    },
                },
            },
            {
                match: "ispark/Park",
                response: {
                    json: [
                        {
                            parkID: 1,
                            parkName: "A",
                            lat: "41",
                            lng: "29",
                            capacity: 10,
                            emptyCapacity: 5,
                            district: "X",
                        },
                    ],
                },
            },
            { match: "TrafficIndex", response: { json: { TI: 40, TI_An: 35, TI_Av: 42 } } },
            { match: "GetLines", response: { json: { Success: true, Error: null, Data: [{ Id: 1, Name: "M2" }] } } },
            { match: "GetAQIStations", response: { json: [{ Id: "1", Name: "Maslak", Location: "POINT (29 41)" }] } },
            { match: "package_list", response: { json: { success: true, result: ["a"] } } },
        ]);

        const program = createProgram(() => client);
        await program.parseAsync(["node", "istanbul-cli", "search", "iski", "--format", "csv"]);
        await program.parseAsync(["node", "istanbul-cli", "stats", "res-1", "--by", "ILCE", "--format", "json"]);
        await program.parseAsync(["node", "istanbul-cli", "health", "--format", "json"]);

        expect(logs[0]).toContain("id,name,title,num_resources");
        expect(JSON.parse(logs[1]).breakdown).toEqual([{ value: "KADIKÖY", count: 2 }]);
        expect(JSON.parse(logs[2]).overallStatus).toBe("healthy");
    });

    it("geçersiz resource_id için exit code 2 ayarlar", async () => {
        const errors: string[] = [];
        vi.spyOn(console, "error").mockImplementation((msg?: unknown) => {
            errors.push(String(msg ?? ""));
        });

        const { client } = createMockClient([]);
        const program = createProgram(() => client);
        await program.parseAsync(["node", "istanbul-cli", "datastore", "../bad"]);

        expect(process.exitCode).toBe(CLI_EXIT_CODES.INVALID_ARGUMENTS);
        expect(errors[0]).toContain("Geçersiz veya güvensiz resource_id");
    });

    it("completion betiklerini üretir ve formatCsv tırnak kaçışını uygular", async () => {
        const logs: string[] = [];
        vi.spyOn(console, "log").mockImplementation((msg?: unknown) => {
            logs.push(String(msg ?? ""));
        });

        const program = createProgram();
        await program.parseAsync(["node", "istanbul-cli", "completion", "zsh"]);

        expect(logs[0]).toContain("#compdef istanbul-cli");
        expect(formatCsv([{ a: 'hello, "world"', b: 2 }])).toBe('a,b\n"hello, ""world""",2');
    });
});
