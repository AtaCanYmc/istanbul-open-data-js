#!/usr/bin/env node
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CallToolRequestSchema, ListToolsRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import { pathToFileURL } from "node:url";
import { RequestOptions } from "../client.js";
import { isAbortError, TimeoutError, ValidationError } from "../common/errors/index.js";
import { CKANDatastoreField, CKANPackage, CKANResource } from "../endpoints/ckan.js";
import { IstanbulAPI } from "../index.js";
import { PACKAGE_VERSION } from "../version.js";

const DISALLOWED_PROPERTIES = new Set(["__proto__", "constructor", "prototype", "client", "cache", "clearCache"]);
const MAX_RESPONSE_BYTES = 64 * 1024;
const MAX_SEARCH_LIMIT = 50;
const MAX_DATASTORE_LIMIT = 100;
const MAX_RESOURCE_LIMIT = 20;
const MAX_FIELD_LIMIT = 100;
const MAX_FILTER_COUNT = 50;
const MAX_FIELDS_PER_QUERY = 50;

type ToolArguments = Record<string, unknown>;

class ToolError extends Error {
    constructor(
        readonly code: string,
        message: string,
    ) {
        super(message);
    }
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getArguments(value: unknown): ToolArguments {
    if (value === undefined) {
        return {};
    }
    if (!isRecord(value)) {
        throw new ToolError("INVALID_ARGUMENTS", "Araç argümanları bir JSON nesnesi olmalıdır.");
    }
    return value;
}

function requiredString(args: ToolArguments, name: string, maximumLength = 1000): string {
    const value = args[name];
    if (typeof value !== "string" || value.trim() === "" || value.length > maximumLength) {
        throw new ToolError(
            "INVALID_ARGUMENTS",
            `'${name}' boş olmayan ve ${maximumLength} karakteri aşmayan bir metin olmalıdır.`,
        );
    }
    return value.trim();
}

function optionalString(args: ToolArguments, name: string, maximumLength = 1000): string | undefined {
    const value = args[name];
    if (value === undefined) {
        return undefined;
    }
    if (typeof value !== "string" || value.length > maximumLength) {
        throw new ToolError("INVALID_ARGUMENTS", `'${name}' ${maximumLength} karakteri aşmayan bir metin olmalıdır.`);
    }
    return value;
}

function optionalInteger(
    args: ToolArguments,
    name: string,
    defaultValue: number,
    minimum: number,
    maximum: number,
): number {
    const value = args[name] === undefined ? defaultValue : args[name];
    if (typeof value !== "number" || !Number.isSafeInteger(value) || value < minimum || value > maximum) {
        throw new ToolError(
            "INVALID_ARGUMENTS",
            `'${name}' ${minimum} ile ${maximum} arasında bir tam sayı olmalıdır.`,
        );
    }
    return value;
}

function validateFilters(value: unknown): Record<string, string | number | boolean> | undefined {
    if (value === undefined) {
        return undefined;
    }
    if (!isRecord(value) || Object.keys(value).length > MAX_FILTER_COUNT) {
        throw new ToolError(
            "INVALID_ARGUMENTS",
            `'filters' en fazla ${MAX_FILTER_COUNT} kayıt içeren bir nesne olmalıdır.`,
        );
    }

    const filters: Record<string, string | number | boolean> = {};
    for (const [field, filterValue] of Object.entries(value)) {
        if (
            field.trim() === "" ||
            field.length > 200 ||
            ["__proto__", "constructor", "prototype"].includes(field) ||
            !["string", "number", "boolean"].includes(typeof filterValue) ||
            (typeof filterValue === "number" && !Number.isFinite(filterValue)) ||
            (typeof filterValue === "string" && filterValue.length > 1000)
        ) {
            throw new ToolError(
                "INVALID_ARGUMENTS",
                "Filtre alan adı güvenli olmalı; değeri metin, sayı veya boolean olmalıdır.",
            );
        }
        filters[field] = filterValue as string | number | boolean;
    }
    return filters;
}

function validateFields(value: unknown): string[] | undefined {
    if (value === undefined) {
        return undefined;
    }
    if (!Array.isArray(value) || value.length > MAX_FIELDS_PER_QUERY) {
        throw new ToolError(
            "INVALID_ARGUMENTS",
            `'fields', ${MAX_FIELDS_PER_QUERY} adede kadar alan adı içeren bir dizi olmalıdır.`,
        );
    }
    if (value.some((field) => typeof field !== "string" || field.trim() === "" || field.length > 200)) {
        throw new ToolError(
            "INVALID_ARGUMENTS",
            "Her alan adı boş olmayan ve 200 karakteri aşmayan bir metin olmalıdır.",
        );
    }
    return value.map((field: string) => field.trim());
}

function jsonResponse(value: unknown, isError = false) {
    const text = JSON.stringify(value, null, 2);
    if (text === undefined) {
        throw new ToolError("INVALID_RESULT", "Sonuç JSON biçimine dönüştürülemedi.");
    }
    const response = {
        content: [{ type: "text" as const, text }],
        ...(isRecord(value) ? { structuredContent: value } : {}),
        ...(isError ? { isError: true } : {}),
    };
    if (Buffer.byteLength(JSON.stringify(response), "utf8") > MAX_RESPONSE_BYTES) {
        throw new ToolError(
            "RESPONSE_TOO_LARGE",
            `Araç sonucu ${MAX_RESPONSE_BYTES} baytlık yanıt sınırını aşıyor. Limiti düşürün veya daha az alan seçin.`,
        );
    }
    return response;
}

function errorResponse(error: unknown) {
    let code = "UPSTREAM_ERROR";
    if (error instanceof ToolError) {
        code = error.code;
    } else if (error instanceof TimeoutError) {
        code = "TIMEOUT";
    } else if (isAbortError(error)) {
        code = "REQUEST_CANCELLED";
    } else if (error instanceof ValidationError) {
        code = "VALIDATION_ERROR";
    }
    const message = (error instanceof Error ? error.message : "Bilinmeyen bir hata oluştu.").slice(0, 1000);
    return jsonResponse({ error: { code, message } }, true);
}

export function getEndpoints(api: IstanbulAPI): string[] {
    const endpoints: string[] = [];
    for (const [namespace, service] of Object.entries(api)) {
        if (
            typeof service === "object" &&
            service !== null &&
            !DISALLOWED_PROPERTIES.has(namespace) &&
            Object.prototype.hasOwnProperty.call(api, namespace)
        ) {
            for (const methodName of Object.keys(service)) {
                if (!DISALLOWED_PROPERTIES.has(methodName) && typeof (service as any)[methodName] === "function") {
                    endpoints.push(`${namespace}.${methodName}`);
                }
            }
        }
    }
    return endpoints;
}

function datasetSummary(pkg: CKANPackage) {
    return {
        id: pkg.id,
        name: pkg.name,
        title: pkg.title,
        notes: pkg.notes?.slice(0, 500),
        notes_truncated: (pkg.notes?.length ?? 0) > 500,
        organization: pkg.organization ? { name: pkg.organization.name, title: pkg.organization.title } : undefined,
        num_resources: pkg.num_resources,
        tags: (pkg.tags ?? []).slice(0, 10).map((tag) => tag.name),
    };
}

function resourceSummary(resource: CKANResource) {
    return {
        id: resource.id,
        name: resource.name,
        description: resource.description?.slice(0, 500),
        format: resource.format,
        url: resource.url,
        datastore_active: resource.datastore_active === true,
    };
}

function fieldSummary(field: CKANDatastoreField) {
    return {
        id: field.id,
        type: field.type,
        label: field.info?.label,
        notes: field.info?.notes?.slice(0, 200),
    };
}

async function inspectDataset(api: IstanbulAPI, args: ToolArguments, requestOptions?: RequestOptions<any>) {
    const dataset = requiredString(args, "dataset");
    const resourceLimit = optionalInteger(args, "resource_limit", 20, 1, MAX_RESOURCE_LIMIT);
    const pkg = await api.ckan.getPackage(dataset, requestOptions);
    const allResources = pkg.resources ?? [];
    const resources = [];
    let schemaError = false;

    for (const resource of allResources.slice(0, resourceLimit)) {
        const inspected = resourceSummary(resource);
        if (inspected.datastore_active) {
            try {
                const schema = await api.ckan.searchDatastore(resource.id, { limit: 0 }, requestOptions);
                const fields = schema.fields ?? [];
                Object.assign(inspected, {
                    fields: fields.slice(0, MAX_FIELD_LIMIT).map(fieldSummary),
                    fields_total: fields.length,
                    fields_truncated: fields.length > MAX_FIELD_LIMIT,
                });
            } catch (error) {
                schemaError = true;
                Object.assign(inspected, {
                    schema_error: error instanceof Error ? error.message : "Şema sorgusu hatası.",
                });
            }
        }
        resources.push(inspected);
    }

    return {
        dataset: datasetSummary(pkg),
        resources,
        resources_returned: resources.length,
        resources_total: allResources.length,
        resources_truncated: allResources.length > resources.length,
        schema_errors: schemaError,
    };
}

export interface McpServerOptions {
    timeoutMs?: number;
}

export function createMcpServer(api: IstanbulAPI = new IstanbulAPI(), options: McpServerOptions = {}): Server {
    const server = new Server(
        {
            name: "istanbul-open-data-mcp",
            version: PACKAGE_VERSION,
        },
        {
            capabilities: {
                tools: {},
            },
        },
    );

    server.setRequestHandler(ListToolsRequestSchema, async () => ({
        tools: [
            {
                name: "search_datasets",
                description: "İBB CKAN veri seti kataloğunda arama yapar.",
                inputSchema: {
                    type: "object",
                    properties: {
                        query: { type: "string", minLength: 1, maxLength: 500 },
                        limit: { type: "integer", minimum: 1, maximum: MAX_SEARCH_LIMIT, default: 10 },
                        offset: { type: "integer", minimum: 0, default: 0 },
                        fq: { type: "string", maxLength: 1000 },
                        sort: { type: "string", maxLength: 200 },
                    },
                    required: ["query"],
                },
            },
            {
                name: "inspect_dataset",
                description: "İBB CKAN veri setini, kaynaklarını ve aktif Datastore alan şemasını inceler.",
                inputSchema: {
                    type: "object",
                    properties: {
                        dataset: { type: "string", minLength: 1, maxLength: 1000 },
                        resource_limit: { type: "integer", minimum: 1, maximum: MAX_RESOURCE_LIMIT, default: 20 },
                    },
                    required: ["dataset"],
                },
            },
            {
                name: "query_datastore",
                description: "İBB CKAN Datastore kaynağını filtre, alan seçimi, arama ve sıralamayla sorgular.",
                inputSchema: {
                    type: "object",
                    properties: {
                        resource_id: { type: "string", minLength: 1, maxLength: 1000 },
                        query: { type: "string", maxLength: 1000 },
                        filters: { type: "object", maxProperties: MAX_FILTER_COUNT },
                        fields: { type: "array", items: { type: "string" }, maxItems: MAX_FIELDS_PER_QUERY },
                        sort: { type: "string", maxLength: 200 },
                        limit: { type: "integer", minimum: 1, maximum: MAX_DATASTORE_LIMIT, default: 20 },
                        offset: { type: "integer", minimum: 0, default: 0 },
                    },
                    required: ["resource_id"],
                },
            },
            {
                name: "summarize_datastore",
                description:
                    "CKAN Datastore kaynağının toplam kayıt sayısını, alanlarını ve isteğe bağlı grup dağılımını özetler.",
                inputSchema: {
                    type: "object",
                    properties: {
                        resource_id: { type: "string", minLength: 1, maxLength: 1000 },
                        group_by: { type: "string", minLength: 1, maxLength: 200 },
                        sample_limit: { type: "integer", minimum: 1, maximum: 1000, default: 500 },
                        top_n: { type: "integer", minimum: 1, maximum: 100, default: 20 },
                    },
                    required: ["resource_id"],
                },
            },
            {
                name: "list_endpoints",
                description: "Çağrılabilir tüm İBB servis metotlarını listeler.",
                inputSchema: {
                    type: "object",
                    properties: {},
                },
            },
            {
                name: "call_endpoint",
                description:
                    "Belirli bir İBB servis metodunu (ör. ispark.getParklar, trafik.getTrafikIndeksi) çağırır.",
                inputSchema: {
                    type: "object",
                    properties: {
                        namespace: { type: "string" },
                        endpoint_name: { type: "string" },
                        args: { type: "array", items: {} },
                    },
                    required: ["namespace", "endpoint_name"],
                },
            },
        ],
    }));

    server.setRequestHandler(CallToolRequestSchema, async (request, extra) => {
        try {
            const args = getArguments(request.params.arguments);
            const requestOptions: RequestOptions<any> | undefined =
                options.timeoutMs !== undefined || extra?.signal
                    ? {
                          ...(options.timeoutMs !== undefined ? { timeoutMs: options.timeoutMs } : {}),
                          ...(extra?.signal ? { signal: extra.signal } : {}),
                      }
                    : undefined;

            switch (request.params.name) {
                case "search_datasets": {
                    const query = requiredString(args, "query", 500);
                    const limit = optionalInteger(args, "limit", 10, 1, MAX_SEARCH_LIMIT);
                    const offset = optionalInteger(args, "offset", 0, 0, Number.MAX_SAFE_INTEGER);
                    const fq = optionalString(args, "fq", 1000)?.trim() || undefined;
                    const sort = optionalString(args, "sort", 200)?.trim() || undefined;
                    const result = await api.ckan.searchPackages(
                        query,
                        {
                            rows: limit,
                            start: offset,
                            ...(fq !== undefined ? { fq } : {}),
                            ...(sort !== undefined ? { sort } : {}),
                        },
                        requestOptions,
                    );
                    return jsonResponse({
                        count: result.count,
                        limit,
                        offset,
                        results: result.results.map(datasetSummary),
                    });
                }
                case "inspect_dataset": {
                    const result = await inspectDataset(api, args, requestOptions);
                    return jsonResponse(result, result.schema_errors);
                }
                case "query_datastore": {
                    const resourceId = requiredString(args, "resource_id");
                    const limit = optionalInteger(args, "limit", 20, 1, MAX_DATASTORE_LIMIT);
                    const offset = optionalInteger(args, "offset", 0, 0, Number.MAX_SAFE_INTEGER);
                    const query = optionalString(args, "query");
                    const sort = optionalString(args, "sort", 200);
                    const filters = validateFilters(args.filters);
                    const fields = validateFields(args.fields);
                    const result = await api.ckan.searchDatastore(
                        resourceId,
                        {
                            ...(query !== undefined ? { q: query } : {}),
                            ...(filters !== undefined ? { filters } : {}),
                            ...(fields !== undefined ? { fields } : {}),
                            ...(sort !== undefined ? { sort } : {}),
                            limit,
                            offset,
                        },
                        requestOptions,
                    );
                    return jsonResponse(result);
                }
                case "summarize_datastore": {
                    const resourceId = requiredString(args, "resource_id");
                    const groupBy = optionalString(args, "group_by", 200)?.trim() || undefined;
                    const sampleLimit = optionalInteger(args, "sample_limit", 500, 1, 1000);
                    const topN = optionalInteger(args, "top_n", 20, 1, 100);
                    const result = await api.ckan.searchDatastore<Record<string, unknown>>(
                        resourceId,
                        { limit: groupBy ? sampleLimit : 0 },
                        requestOptions,
                    );
                    const fields = (result.fields ?? []).slice(0, MAX_FIELD_LIMIT).map(fieldSummary);
                    const records = result.records ?? [];
                    let breakdown: { value: string; count: number }[] | undefined;
                    let breakdownTruncated = false;

                    if (groupBy) {
                        const counts = new Map<string, number>();
                        for (const record of records) {
                            const raw = record[groupBy];
                            const key =
                                raw === null || raw === undefined || String(raw).trim() === ""
                                    ? "(boş)"
                                    : String(raw).trim();
                            counts.set(key, (counts.get(key) ?? 0) + 1);
                        }
                        const sorted = Array.from(counts.entries())
                            .map(([value, count]) => ({ value, count }))
                            .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));
                        breakdownTruncated = sorted.length > topN;
                        breakdown = sorted.slice(0, topN);
                    }

                    return jsonResponse({
                        resource_id: resourceId,
                        total: result.total,
                        sampled: records.length,
                        field_count: (result.fields ?? []).length,
                        fields,
                        ...(groupBy ? { group_by: groupBy, breakdown, breakdown_truncated: breakdownTruncated } : {}),
                    });
                }
                case "list_endpoints":
                    return jsonResponse(getEndpoints(api));
                case "call_endpoint": {
                    const namespace = requiredString(args, "namespace");
                    const endpointName = requiredString(args, "endpoint_name");
                    const endpointArgs = args.args ?? [];
                    if (!Array.isArray(endpointArgs)) {
                        throw new ToolError("INVALID_ARGUMENTS", "'args' bir dizi olmalıdır.");
                    }
                    if (DISALLOWED_PROPERTIES.has(namespace) || !Object.prototype.hasOwnProperty.call(api, namespace)) {
                        throw new ToolError("INVALID_ENDPOINT", `'${namespace}' ad alanı geçersiz veya yetkisiz.`);
                    }
                    const service = (api as any)[namespace];
                    if (
                        !service ||
                        typeof service !== "object" ||
                        DISALLOWED_PROPERTIES.has(endpointName) ||
                        !Object.prototype.hasOwnProperty.call(service, endpointName)
                    ) {
                        throw new ToolError(
                            "INVALID_ENDPOINT",
                            `'${endpointName}' metodu '${namespace}' ad alanında bulunamadı.`,
                        );
                    }
                    const method = service[endpointName];
                    if (typeof method !== "function") {
                        throw new ToolError("INVALID_ENDPOINT", `'${endpointName}' çağrılabilir değil.`);
                    }
                    return jsonResponse(await method.apply(service, endpointArgs));
                }
                default:
                    throw new ToolError("UNKNOWN_TOOL", `'${request.params.name}' aracı bulunamadı.`);
            }
        } catch (error) {
            return errorResponse(error);
        }
    });

    return server;
}

async function main() {
    const transport = new StdioServerTransport();
    await createMcpServer().connect(transport);
    console.error("İstanbul Açık Veri MCP Sunucusu stdio üzerinden başlatıldı.");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    main().catch((error) => {
        console.error("MCP Sunucusu başlatılırken hata oluştu:", error);
        process.exit(1);
    });
}
