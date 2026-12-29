import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { describe, expect, it } from "vitest";
import { AbortError, IstanbulAPI, TimeoutError, ValidationError, createMockClient } from "../src/index.js";
import { createMcpServer, McpServerOptions } from "../src/mcp/index.js";

async function setupMcp(api: IstanbulAPI, options?: McpServerOptions) {
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    const server = createMcpServer(api, options);
    const client = new Client({ name: "comprehensive-test-client", version: "1.0.0" });

    await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);
    return {
        client,
        close: async () => {
            await Promise.all([client.close(), server.close()]);
        },
    };
}

describe("istanbul-mcp Kapsamlı Araç ve Hata Yönetimi Testleri", () => {
    it("search_datasets fq, sort, notes_truncated ve geçersiz argüman doğrulamasını yönetir", async () => {
        const longNotes = "A".repeat(600);
        const { fetch } = createMockClient([
            {
                match: "package_search",
                response: {
                    json: {
                        success: true,
                        result: {
                            count: 1,
                            results: [
                                {
                                    id: "p1",
                                    name: "test-ds",
                                    title: "Test DS",
                                    notes: longNotes,
                                    organization: { name: "ibb", title: "İBB" },
                                    num_resources: 2,
                                    tags: [{ id: "t1", name: "ulasim" }],
                                },
                            ],
                        },
                    },
                },
            },
        ]);

        const { client, close } = await setupMcp(new IstanbulAPI({ fetch }), { timeoutMs: 5000 });
        try {
            const ok = await client.callTool({
                name: "search_datasets",
                arguments: { query: "metro", limit: 5, offset: 0, fq: "tags:ulasim", sort: "score desc" },
            });
            expect(ok.isError).toBeFalsy();
            const content = ok.structuredContent as any;
            expect(content.results[0].notes_truncated).toBe(true);
            expect(content.results[0].notes).toHaveLength(500);
            expect(content.results[0].organization).toEqual({ name: "ibb", title: "İBB" });

            // 500 karakteri aşan query reddedilmeli
            const tooLong = await client.callTool({
                name: "search_datasets",
                arguments: { query: "x".repeat(501) },
            });
            expect(tooLong.isError).toBe(true);
            expect((tooLong.structuredContent as any).error.code).toBe("INVALID_ARGUMENTS");

            // Limit aralık dışı
            const badLimit = await client.callTool({
                name: "search_datasets",
                arguments: { query: "metro", limit: 999 },
            });
            expect(badLimit.isError).toBe(true);
            expect((badLimit.structuredContent as any).error.code).toBe("INVALID_ARGUMENTS");
        } finally {
            await close();
        }
    });

    it("inspect_dataset kısmi şema hatası, pasif kaynak ve alan/kaynak kırpmasını raporlar", async () => {
        const manyFields = Array.from({ length: 105 }, (_, i) => ({
            id: `f_${i}`,
            type: "text",
            info: { label: `L${i}`, notes: "not" },
        }));

        const { fetch } = createMockClient([
            {
                match: "package_show",
                response: {
                    json: {
                        success: true,
                        result: {
                            id: "p1",
                            name: "ds",
                            title: "DS",
                            num_resources: 3,
                            tags: [],
                            resources: [
                                { id: "r_ok", name: "R1", format: "CSV", url: "https://a", datastore_active: true },
                                { id: "r_err", name: "R2", format: "CSV", url: "https://b", datastore_active: true },
                                { id: "r_off", name: "R3", format: "PDF", url: "https://c", datastore_active: false },
                            ],
                        },
                    },
                },
            },
            {
                match: "resource_id=r_ok",
                response: { json: { success: true, result: { fields: manyFields, records: [], total: 0 } } },
            },
            {
                match: "resource_id=r_err",
                response: { status: 500, json: { success: false } },
            },
        ]);

        const { client, close } = await setupMcp(new IstanbulAPI({ fetch }));
        try {
            const res = await client.callTool({
                name: "inspect_dataset",
                arguments: { dataset: "ds", resource_limit: 2 },
            });
            expect(res.isError).toBe(true);
            const data = res.structuredContent as any;
            expect(data.resources_truncated).toBe(true);
            expect(data.schema_errors).toBe(true);
            expect(data.resources[0].fields_truncated).toBe(true);
            expect(data.resources[0].fields).toHaveLength(100);
            expect(data.resources[1].schema_error).toBeTruthy();
        } finally {
            await close();
        }
    });

    it("query_datastore ve summarize_datastore filtre, alan seçimi, kırpma ve doğrulama hatalarını işler", async () => {
        const { fetch } = createMockClient([
            {
                match: "datastore_search",
                response: {
                    json: {
                        success: true,
                        result: {
                            resource_id: "r1",
                            total: 4,
                            fields: [{ id: "ILCE", type: "text" }],
                            records: [{ ILCE: "KADIKÖY" }, { ILCE: "BEŞİKTAŞ" }, { ILCE: "" }, { ILCE: "ÜSKÜDAR" }],
                        },
                    },
                },
            },
        ]);

        const { client, close } = await setupMcp(new IstanbulAPI({ fetch }));
        try {
            const qOk = await client.callTool({
                name: "query_datastore",
                arguments: {
                    resource_id: "r1",
                    query: "kadikoy",
                    filters: { ILCE: "KADIKÖY", AKTIF: true, YIL: 2026 },
                    fields: ["ILCE"],
                    sort: "ILCE asc",
                    limit: 10,
                    offset: 0,
                },
            });
            expect(qOk.isError).toBeFalsy();

            // Geçersiz filters (nesne değeri)
            const badFilterVal = await client.callTool({
                name: "query_datastore",
                arguments: { resource_id: "r1", filters: { A: { nested: 1 } } },
            });
            expect(badFilterVal.isError).toBe(true);

            // Geçersiz fields (dizi değil / boş string)
            const badFields = await client.callTool({
                name: "query_datastore",
                arguments: { resource_id: "r1", fields: [""] },
            });
            expect(badFields.isError).toBe(true);

            // summarize_datastore group_by olmadan
            const sumPlain = await client.callTool({
                name: "summarize_datastore",
                arguments: { resource_id: "r1" },
            });
            expect((sumPlain.structuredContent as any).total).toBe(4);
            expect((sumPlain.structuredContent as any).breakdown).toBeUndefined();

            // summarize_datastore top_n ile breakdown_truncated
            const sumTop = await client.callTool({
                name: "summarize_datastore",
                arguments: { resource_id: "r1", group_by: "ILCE", top_n: 2 },
            });
            expect((sumTop.structuredContent as any).breakdown).toHaveLength(2);
            expect((sumTop.structuredContent as any).breakdown_truncated).toBe(true);
        } finally {
            await close();
        }
    });

    it("list_endpoints, call_endpoint hataları, bilinmeyen araç, yanıt boyut sınırı ve hata kodu eşlemesi çalışır", async () => {
        const bigPayload = { data: "X".repeat(70 * 1024) };
        const { fetch } = createMockClient([
            { match: "ParkDetay", response: { json: [{ parkID: 42 }] } },
            { match: "TrafficIndex", response: { json: bigPayload } },
            { match: "GetLines", response: { error: new TimeoutError(100) } },
            { match: "GetStations", response: { error: new AbortError("cancelled") } },
            { match: "GetAQIStations", response: { error: new ValidationError("invalid schema") } },
        ]);

        const { client, close } = await setupMcp(new IstanbulAPI({ fetch }));
        try {
            const list = await client.callTool({ name: "list_endpoints", arguments: {} });
            expect(list.isError).toBeFalsy();
            expect(JSON.parse((list.content as any)[0].text)).toContain("ispark.getParklar");

            // args ile call_endpoint
            const detail = await client.callTool({
                name: "call_endpoint",
                arguments: { namespace: "ispark", endpoint_name: "getParkDetay", args: [42] },
            });
            expect(detail.isError).toBeFalsy();

            // args dizi değil
            const badArgs = await client.callTool({
                name: "call_endpoint",
                arguments: { namespace: "ispark", endpoint_name: "getParklar", args: "not-array" },
            });
            expect((badArgs.structuredContent as any).error.code).toBe("INVALID_ARGUMENTS");

            // Geçersiz metot adı
            const badMethod = await client.callTool({
                name: "call_endpoint",
                arguments: { namespace: "ispark", endpoint_name: "nonExistent" },
            });
            expect((badMethod.structuredContent as any).error.code).toBe("INVALID_ENDPOINT");

            // Bilinmeyen araç
            const unknown = await client.callTool({ name: "does_not_exist", arguments: {} });
            expect((unknown.structuredContent as any).error.code).toBe("UNKNOWN_TOOL");

            // 64KB yanıt sınırı aşımı
            const tooLarge = await client.callTool({
                name: "call_endpoint",
                arguments: { namespace: "trafik", endpoint_name: "getTrafikIndeksi" },
            });
            expect(tooLarge.isError).toBe(true);
            expect((tooLarge.structuredContent as any).error.code).toBe("RESPONSE_TOO_LARGE");

            // Hata kodu eşlemeleri: TIMEOUT, REQUEST_CANCELLED, VALIDATION_ERROR
            const timeoutRes = await client.callTool({
                name: "call_endpoint",
                arguments: { namespace: "metro", endpoint_name: "getHatlar" },
            });
            expect((timeoutRes.structuredContent as any).error.code).toBe("TIMEOUT");

            const abortRes = await client.callTool({
                name: "call_endpoint",
                arguments: { namespace: "metro", endpoint_name: "getIstasyonlar" },
            });
            expect((abortRes.structuredContent as any).error.code).toBe("REQUEST_CANCELLED");

            const valRes = await client.callTool({
                name: "call_endpoint",
                arguments: { namespace: "havaKalitesi", endpoint_name: "getIstasyonlar" },
            });
            expect((valRes.structuredContent as any).error.code).toBe("VALIDATION_ERROR");
        } finally {
            await close();
        }
    });
});
