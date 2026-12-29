import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { describe, expect, it } from "vitest";
import { IstanbulAPI, createMockClient } from "../src/index.js";
import { createMcpServer } from "../src/mcp/index.js";

async function setupMcpPair(api: IstanbulAPI) {
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    const server = createMcpServer(api);
    const client = new Client({ name: "test-client", version: "1.0.0" });

    await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);
    return {
        client,
        close: async () => {
            await Promise.all([client.close(), server.close()]);
        },
    };
}

describe("istanbul-mcp Sunucusu", () => {
    it("tüm araçları listeler ve CKAN + call_endpoint çağrılarını çalıştırır", async () => {
        const { fetch } = createMockClient([
            {
                match: "package_search",
                response: {
                    json: {
                        success: true,
                        result: {
                            count: 1,
                            results: [{ id: "p1", name: "iski", title: "İSKİ", num_resources: 1, tags: [] }],
                        },
                    },
                },
            },
            {
                match: "package_show",
                response: {
                    json: {
                        success: true,
                        result: {
                            id: "p1",
                            name: "iski",
                            title: "İSKİ",
                            num_resources: 1,
                            tags: [],
                            resources: [
                                { id: "r1", name: "Baraj", format: "CSV", url: "https://x", datastore_active: true },
                            ],
                        },
                    },
                },
            },
            {
                match: "datastore_search",
                response: {
                    json: {
                        success: true,
                        result: {
                            resource_id: "r1",
                            total: 2,
                            fields: [{ id: "BARAJ", type: "text" }],
                            records: [{ BARAJ: "Ömerli" }, { BARAJ: "Ömerli" }],
                        },
                    },
                },
            },
            { match: "TrafficIndex", response: { json: { TI: 62, TI_An: 58, TI_Av: 65 } } },
        ]);

        const api = new IstanbulAPI({ fetch });
        const { client, close } = await setupMcpPair(api);

        try {
            const tools = await client.listTools();
            const toolNames = tools.tools.map((t) => t.name);
            expect(toolNames).toEqual([
                "search_datasets",
                "inspect_dataset",
                "query_datastore",
                "summarize_datastore",
                "list_endpoints",
                "call_endpoint",
            ]);

            const search = await client.callTool({ name: "search_datasets", arguments: { query: "iski" } });
            expect(search.isError).toBeFalsy();
            expect((search.structuredContent as any).count).toBe(1);

            const inspected = await client.callTool({ name: "inspect_dataset", arguments: { dataset: "iski" } });
            expect((inspected.structuredContent as any).resources[0].fields[0].id).toBe("BARAJ");

            const summary = await client.callTool({
                name: "summarize_datastore",
                arguments: { resource_id: "r1", group_by: "BARAJ" },
            });
            expect((summary.structuredContent as any).breakdown).toEqual([{ value: "Ömerli", count: 2 }]);

            const traffic = await client.callTool({
                name: "call_endpoint",
                arguments: { namespace: "trafik", endpoint_name: "getTrafikIndeksi" },
            });
            expect((traffic.structuredContent as any).TI).toBe(62);
        } finally {
            await close();
        }
    });

    it("yetkisiz ad alanlarını ve prototype pollution girişimlerini reddeder", async () => {
        const api = new IstanbulAPI({ fetch: createMockClient([]).fetch });
        const { client, close } = await setupMcpPair(api);

        try {
            const blockedNs = await client.callTool({
                name: "call_endpoint",
                arguments: { namespace: "__proto__", endpoint_name: "toString" },
            });
            expect(blockedNs.isError).toBe(true);
            expect((blockedNs.structuredContent as any).error.code).toBe("INVALID_ENDPOINT");

            const blockedFilter = await client.callTool({
                name: "query_datastore",
                arguments: { resource_id: "r1", filters: { constructor: "x" } },
            });
            expect(blockedFilter.isError).toBe(true);
            expect((blockedFilter.structuredContent as any).error.code).toBe("INVALID_ARGUMENTS");
        } finally {
            await close();
        }
    });
});
