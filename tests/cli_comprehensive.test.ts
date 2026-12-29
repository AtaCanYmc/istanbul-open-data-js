import { afterEach, describe, expect, it, vi } from "vitest";
import { CLI_EXIT_CODES, createProgram, formatCsv } from "../src/cli/index.js";
import { createMockClient } from "../src/index.js";

function captureConsole() {
    const logs: string[] = [];
    const errors: string[] = [];
    vi.spyOn(console, "log").mockImplementation((msg?: unknown) => {
        logs.push(String(msg ?? ""));
    });
    vi.spyOn(console, "error").mockImplementation((msg?: unknown) => {
        errors.push(String(msg ?? ""));
    });
    return { logs, errors };
}

describe("istanbul-cli Kapsamlı Komut ve Format Testleri", () => {
    afterEach(() => {
        vi.restoreAllMocks();
        process.exitCode = undefined;
    });

    it("search komutunu table, json, ndjson, boş sonuç ve hatalı argümanlarla çalıştırır", async () => {
        const { logs, errors } = captureConsole();
        const { client } = createMockClient([
            {
                match: "q=empty",
                response: { json: { success: true, result: { count: 0, results: [] } } },
            },
            {
                match: "package_search",
                response: {
                    json: {
                        success: true,
                        result: {
                            count: 1,
                            results: [
                                {
                                    id: "1",
                                    name: "uzun-veri-seti-slug",
                                    title: "Çok uzun bir İstanbul Büyükşehir Belediyesi açık veri seti başlığı örneği",
                                    num_resources: 3,
                                },
                            ],
                        },
                    },
                },
            },
        ]);

        await createProgram(() => client).parseAsync(["node", "istanbul-cli", "search", "metro"]);
        await createProgram(() => client).parseAsync(["node", "istanbul-cli", "search", "metro", "--format", "json"]);
        await createProgram(() => client).parseAsync(["node", "istanbul-cli", "search", "metro", "--format", "ndjson"]);
        await createProgram(() => client).parseAsync(["node", "istanbul-cli", "search", "empty"]);

        expect(logs.some((l) => l.includes("Toplam bulunan veri seti: 1"))).toBe(true);
        expect(logs.some((l) => l.includes("..."))).toBe(true);
        expect(logs.some((l) => l.includes('"uzun-veri-seti-slug"'))).toBe(true);
        expect(logs.some((l) => l.includes("eşleşen veri seti bulunamadı"))).toBe(true);

        // --pretty ve --compact çakışması
        await createProgram(() => client).parseAsync([
            "node",
            "istanbul-cli",
            "--pretty",
            "--compact",
            "search",
            "metro",
        ]);
        expect(process.exitCode).toBe(CLI_EXIT_CODES.INVALID_ARGUMENTS);
        expect(errors.some((e) => e.includes("aynı anda kullanılamaz"))).toBe(true);

        // Geçersiz --offset
        process.exitCode = undefined;
        await createProgram(() => client).parseAsync(["node", "istanbul-cli", "search", "metro", "--offset", "-1"]);
        expect(process.exitCode).toBe(CLI_EXIT_CODES.INVALID_ARGUMENTS);
        expect(errors.some((e) => e.includes("sıfır veya pozitif"))).toBe(true);
    });

    it("inspect komutunu table, json, csv, ndjson ve hata durumlarında çalıştırır", async () => {
        const { logs, errors } = captureConsole();
        const { client } = createMockClient([
            {
                match: "id=fail",
                response: { status: 404, json: { success: false, error: { message: "Not found" } } },
            },
            {
                match: "package_show",
                response: {
                    json: {
                        success: true,
                        result: {
                            id: "p1",
                            name: "ispark-verisi",
                            title: "İSPARK Verisi",
                            organization: { title: "İSPARK A.Ş." },
                            resources: [
                                {
                                    id: "r1",
                                    name: "Otoparklar",
                                    format: "CSV",
                                    datastore_active: true,
                                    url: "https://data.ibb.gov.tr/r1",
                                },
                                {
                                    id: "r2",
                                    name: "Meta",
                                    format: "JSON",
                                    datastore_active: false,
                                    url: "https://data.ibb.gov.tr/r2",
                                },
                            ],
                        },
                    },
                },
            },
        ]);

        await createProgram(() => client).parseAsync(["node", "istanbul-cli", "inspect", "ispark-verisi"]);
        await createProgram(() => client).parseAsync([
            "node",
            "istanbul-cli",
            "inspect",
            "ispark-verisi",
            "--format",
            "json",
        ]);
        await createProgram(() => client).parseAsync([
            "node",
            "istanbul-cli",
            "inspect",
            "ispark-verisi",
            "--format",
            "csv",
        ]);
        await createProgram(() => client).parseAsync([
            "node",
            "istanbul-cli",
            "inspect",
            "ispark-verisi",
            "--format",
            "ndjson",
        ]);

        expect(logs.some((l) => l.includes("İSPARK A.Ş."))).toBe(true);
        expect(logs.some((l) => l.includes("aktif") && l.includes("pasif"))).toBe(true);
        expect(logs.some((l) => l.includes("id,name,format,datastore_active,url"))).toBe(true);

        await createProgram(() => client).parseAsync(["node", "istanbul-cli", "inspect", "fail"]);
        expect(process.exitCode).toBe(CLI_EXIT_CODES.UPSTREAM_ERROR);
        expect(errors.length).toBeGreaterThan(0);
    });

    it("datastore komutunu tüm formatlar, --query, --filter, --timeout ve hatalı filtrelerle çalıştırır", async () => {
        const { logs, errors } = captureConsole();
        const { client, calls } = createMockClient([
            {
                match: "datastore_search",
                response: {
                    json: {
                        success: true,
                        result: {
                            resource_id: "res_1",
                            total: 1,
                            records: [{ _id: 1, ILCE: "KADIKÖY", META: { k: 1 } }],
                        },
                    },
                },
            },
        ]);

        const ac = new AbortController();
        await createProgram(() => client, ac.signal).parseAsync([
            "node",
            "istanbul-cli",
            "--timeout",
            "5000",
            "datastore",
            "res_1",
            "-q",
            "kadikoy",
            "--filter",
            "ILCE=KADIKÖY",
            "--filter",
            "YIL=2026",
            "--limit",
            "5",
            "--offset",
            "0",
        ]);
        await createProgram(() => client).parseAsync([
            "node",
            "istanbul-cli",
            "datastore",
            "res_1",
            "--format",
            "json",
        ]);
        await createProgram(() => client).parseAsync(["node", "istanbul-cli", "datastore", "res_1", "--format", "csv"]);
        await createProgram(() => client).parseAsync([
            "node",
            "istanbul-cli",
            "datastore",
            "res_1",
            "--format",
            "ndjson",
        ]);

        expect(calls[0].url).toContain("q=kadikoy");
        expect(logs.some((l) => l.includes("Toplam kayıt: 1"))).toBe(true);
        expect(logs.some((l) => l.includes("_id,ILCE,META"))).toBe(true);

        // Hatalı ve yinelenen filtreler
        await createProgram(() => client).parseAsync(["node", "istanbul-cli", "datastore", "res_1", "--filter", "bad"]);
        expect(process.exitCode).toBe(CLI_EXIT_CODES.INVALID_ARGUMENTS);
        expect(errors.some((e) => e.includes("Geçersiz veya yinelenen filtre"))).toBe(true);

        process.exitCode = undefined;
        await createProgram(() => client).parseAsync([
            "node",
            "istanbul-cli",
            "datastore",
            "res_1",
            "--filter",
            "A=1",
            "--filter",
            "A=2",
        ]);
        expect(process.exitCode).toBe(CLI_EXIT_CODES.INVALID_ARGUMENTS);
    });

    it("stats komutunu --by olmadan, boş değerlerle, csv/ndjson/table ve geçersiz ID ile çalıştırır", async () => {
        const { logs } = captureConsole();
        const { client } = createMockClient([
            {
                match: "datastore_search",
                response: {
                    json: {
                        success: true,
                        result: {
                            total: 3,
                            fields: [
                                { id: "ILCE", type: "text" },
                                { id: "ADET", type: "int" },
                            ],
                            records: [{ ILCE: "BEŞİKTAŞ" }, { ILCE: null }, { ILCE: "ADALAR" }],
                        },
                    },
                },
            },
        ]);

        await createProgram(() => client).parseAsync(["node", "istanbul-cli", "stats", "res-1"]);
        await createProgram(() => client).parseAsync(["node", "istanbul-cli", "stats", "res-1", "--by", "ILCE"]);
        await createProgram(() => client).parseAsync([
            "node",
            "istanbul-cli",
            "stats",
            "res-1",
            "--by",
            "ILCE",
            "--format",
            "csv",
        ]);
        await createProgram(() => client).parseAsync(["node", "istanbul-cli", "stats", "res-1", "--format", "ndjson"]);

        expect(logs.some((l) => l.includes("Total Records:"))).toBe(true);
        expect(logs.some((l) => l.includes("(boş)"))).toBe(true);
        expect(logs.some((l) => l.includes("value,count"))).toBe(true);

        await createProgram(() => client).parseAsync(["node", "istanbul-cli", "stats", "../bad"]);
        expect(process.exitCode).toBe(CLI_EXIT_CODES.INVALID_ARGUMENTS);
    });

    it("ispark, trafik, health ve completion komutlarının tüm format ve hata yollarını kapsar", async () => {
        const { logs, errors } = captureConsole();
        const { client } = createMockClient([
            {
                match: "ispark/Park",
                response: {
                    json: [
                        {
                            parkID: 1,
                            parkName: "Taksim",
                            district: "BEYOĞLU",
                            capacity: 100,
                            emptyCapacity: 0,
                            isOpen: 0,
                        },
                    ],
                },
            },
            { match: "TrafficIndex", response: { json: { TI: 60, TI_An: 55, TI_Av: 64 } } },
        ]);

        await createProgram(() => client).parseAsync(["node", "istanbul-cli", "ispark"]);
        await createProgram(() => client).parseAsync(["node", "istanbul-cli", "ispark", "--format", "json"]);
        await createProgram(() => client).parseAsync(["node", "istanbul-cli", "ispark", "--format", "csv"]);
        await createProgram(() => client).parseAsync(["node", "istanbul-cli", "trafik"]);
        await createProgram(() => client).parseAsync(["node", "istanbul-cli", "trafik", "--format", "csv"]);
        await createProgram(() => client).parseAsync(["node", "istanbul-cli", "trafik", "--format", "ndjson"]);

        expect(logs.some((l) => l.includes("Hayır"))).toBe(true);
        expect(logs.some((l) => l.includes("%60"))).toBe(true);

        // health: tüm problar başarısız -> exitCode = 1 ve table/csv/ndjson
        const { client: failClient } = createMockClient([{ match: () => true, response: { status: 503, json: {} } }]);
        await createProgram(() => failClient).parseAsync(["node", "istanbul-cli", "health"]);
        expect(process.exitCode).toBe(CLI_EXIT_CODES.UPSTREAM_ERROR);

        process.exitCode = undefined;
        await createProgram(() => failClient).parseAsync(["node", "istanbul-cli", "health", "--format", "csv"]);
        await createProgram(() => failClient).parseAsync(["node", "istanbul-cli", "health", "--format", "ndjson"]);
        expect(logs.some((l) => l.includes("name,status,latencyMs"))).toBe(true);

        // completion: bash, fish ve desteklenmeyen kabuk
        process.exitCode = undefined;
        await createProgram().parseAsync(["node", "istanbul-cli", "completion", "bash"]);
        await createProgram().parseAsync(["node", "istanbul-cli", "completion", "fish"]);
        expect(logs.some((l) => l.includes("_istanbul_cli_completions"))).toBe(true);
        expect(logs.some((l) => l.includes("complete -c istanbul-cli"))).toBe(true);

        await createProgram().parseAsync(["node", "istanbul-cli", "completion", "powershell"]);
        expect(process.exitCode).toBe(CLI_EXIT_CODES.INVALID_ARGUMENTS);
        expect(errors.some((e) => e.includes("Desteklenmeyen kabuk"))).toBe(true);

        // formatCsv boş dizi ve nesne hücresi
        expect(formatCsv([])).toBe("");
        expect(formatCsv([{ a: null, b: { nested: 1 } }])).toBe('a,b\n,"{""nested"":1}"');
    });
});
