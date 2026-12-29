import { CacheProvider, MemoryCache, MemoryCacheOptions } from "./common/cache/memoryCache.js";
import {
    AbortError,
    ApiError,
    isAbortError,
    IstanbulError,
    NetworkError,
    TimeoutError,
    ValidationError,
} from "./common/errors/index.js";
import { executeWithRetry, parseRetryAfter, RetryConfig } from "./common/retry/retryMiddleware.js";
import { fetchJsonpSafe } from "./common/transport/jsonp.js";
import { buildSoapEnvelope, extractSoapJsonResult } from "./common/transport/soap.js";
import { CsvParseOptions, parseCsvRecords } from "./common/utils/csv.js";
import { ResponseValidator } from "./common/utils/validation.js";

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export type BrowserTransportMode = "jsonp" | "fetch" | "fetch-first";

export type CacheMode = "default" | "no-cache" | "reload";

export type QueryParams = Record<string, string | number | boolean | null | undefined>;

export interface IstanbulLogger {
    debug?: (message: string, meta?: Record<string, unknown>) => void;
    info?: (message: string, meta?: Record<string, unknown>) => void;
    warn?: (message: string, meta?: Record<string, unknown>) => void;
    error?: (message: string, meta?: Record<string, unknown>) => void;
}

export interface IstanbulRequestContext {
    url: string;
    operation: "get" | "post" | "soap" | "ckan" | "dump" | "csv";
    cacheKey?: string;
}

export interface IstanbulResponseContext extends IstanbulRequestContext {
    durationMs: number;
    fromCache: boolean;
}

export interface IstanbulErrorContext extends IstanbulRequestContext {
    durationMs: number;
    error: unknown;
}

export interface IstanbulInterceptors {
    onRequest?: (ctx: IstanbulRequestContext) => void | Promise<void>;
    onResponse?: (ctx: IstanbulResponseContext) => void | Promise<void>;
    onError?: (ctx: IstanbulErrorContext) => void | Promise<void>;
}

export interface RequestOptions<T = unknown> {
    /** İstek bazlı zaman aşımı süresi (ms). 0 verilirse istemci varsayılanı devre dışı bırakılır. */
    timeoutMs?: number;
    /** İsteği iptal etmek için AbortSignal */
    signal?: AbortSignal;
    /** İstek bazlı çalışma zamanı yanıt doğrulayıcısı */
    validate?: ResponseValidator<T>;
    /** İstek bazlı önbellek davranışı ('default' | 'no-cache' | 'reload'). Varsayılan: 'default'. */
    cache?: CacheMode;
}

export interface CsvRequestOptions<T = unknown> extends RequestOptions<T>, CsvParseOptions {}

export interface IstanbulClientOptions {
    /** İBB API taban adresi. Varsayılan: https://api.ibb.gov.tr/ */
    baseUrl?: string;
    /** İBB CKAN Açık Veri Portalı API adresi. Varsayılan: https://data.ibb.gov.tr/api/3/action/ */
    ckanBaseUrl?: string;
    /** İBB CKAN Datastore Dump adresi. Varsayılan: https://data.ibb.gov.tr/datastore/dump/ */
    ckanDumpBaseUrl?: string;
    /** In-Memory TTL Cache (true: varsayılan 5dk, ayar objesi veya özel CacheProvider) */
    cache?: boolean | MemoryCacheOptions | CacheProvider;
    /** İstek yeniden deneme (retry) yapılandırması */
    retry?: boolean | RetryConfig;
    /** Varsayılan istek zaman aşımı süresi (ms) */
    timeoutMs?: number;
    /** Özel fetch implementasyonu */
    fetch?: FetchLike;
    /** Tarayıcı ortamında CKAN/Dump taşıma modu ('jsonp' | 'fetch' | 'fetch-first'). Varsayılan: 'jsonp'. */
    browserTransport?: BrowserTransportMode;
    /** İsteğe bağlı global çalışma zamanı yanıt doğrulayıcısı */
    responseValidator?: ResponseValidator<any>;
    /** İsteğe bağlı yapılandırılmış logger */
    logger?: IstanbulLogger;
    /** İstek/yanıt/hata yaşam döngüsü kancaları */
    interceptors?: IstanbulInterceptors;
}

const DEFAULT_BASE_URL = "https://api.ibb.gov.tr/";
const DEFAULT_CKAN_BASE_URL = "https://data.ibb.gov.tr/api/3/action/";
const DEFAULT_CKAN_DUMP_BASE_URL = "https://data.ibb.gov.tr/datastore/dump/";

function isBrowserEnv(): boolean {
    return typeof window !== "undefined";
}

function createHttpApiError(res: Response, message: string, url: string): ApiError {
    const retryAfterHeader = typeof res.headers?.get === "function" ? res.headers.get("retry-after") : null;
    const retryAfterMs = parseRetryAfter(retryAfterHeader);
    return new ApiError(message, {
        status: res.status,
        retryAfterMs,
        url,
    });
}

function assertSafeRelativePath(path: string, label: string): string {
    const normalized = path.replace(/^\/+/, "");
    let decoded = normalized;
    try {
        decoded = decodeURIComponent(normalized);
    } catch {
        throw new Error(`Geçersiz veya güvensiz ${label}: ${path}`);
    }
    if (
        normalized.includes("..") ||
        decoded.includes("..") ||
        normalized.includes("\\") ||
        decoded.includes("\\") ||
        /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(normalized) ||
        /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(decoded)
    ) {
        throw new Error(`Geçersiz veya güvensiz ${label}: ${path}`);
    }
    return normalized;
}

export class IstanbulClient {
    private readonly baseUrl: string;
    private readonly ckanBaseUrl: string;
    private readonly ckanDumpBaseUrl: string;
    private readonly cacheProvider?: CacheProvider;
    private readonly retryConfig?: boolean | RetryConfig;
    private readonly defaultTimeoutMs?: number;
    private readonly customFetch?: FetchLike;
    private readonly browserTransport: BrowserTransportMode;
    private readonly responseValidator?: ResponseValidator<any>;
    private readonly logger?: IstanbulLogger;
    private readonly interceptors?: IstanbulInterceptors;

    constructor(
        baseUrlOrOptions: string | IstanbulClientOptions = DEFAULT_BASE_URL,
        ckanBaseUrl = DEFAULT_CKAN_BASE_URL,
        ckanDumpBaseUrl = DEFAULT_CKAN_DUMP_BASE_URL,
    ) {
        if (typeof baseUrlOrOptions === "object" && baseUrlOrOptions !== null) {
            this.baseUrl = baseUrlOrOptions.baseUrl ?? DEFAULT_BASE_URL;
            this.ckanBaseUrl = baseUrlOrOptions.ckanBaseUrl ?? DEFAULT_CKAN_BASE_URL;
            this.ckanDumpBaseUrl = baseUrlOrOptions.ckanDumpBaseUrl ?? DEFAULT_CKAN_DUMP_BASE_URL;
            this.retryConfig = baseUrlOrOptions.retry;
            this.defaultTimeoutMs = baseUrlOrOptions.timeoutMs;
            this.customFetch = baseUrlOrOptions.fetch;
            this.browserTransport = baseUrlOrOptions.browserTransport ?? "jsonp";
            this.responseValidator = baseUrlOrOptions.responseValidator;
            this.logger = baseUrlOrOptions.logger;
            this.interceptors = baseUrlOrOptions.interceptors;

            if (baseUrlOrOptions.cache === true) {
                this.cacheProvider = new MemoryCache();
            } else if (typeof baseUrlOrOptions.cache === "object" && baseUrlOrOptions.cache !== null) {
                if ("get" in baseUrlOrOptions.cache) {
                    this.cacheProvider = baseUrlOrOptions.cache as CacheProvider;
                } else {
                    this.cacheProvider = new MemoryCache(baseUrlOrOptions.cache);
                }
            }
        } else {
            this.baseUrl = baseUrlOrOptions;
            this.ckanBaseUrl = ckanBaseUrl;
            this.ckanDumpBaseUrl = ckanDumpBaseUrl;
            this.browserTransport = "jsonp";
        }
    }

    get cache(): CacheProvider | undefined {
        return this.cacheProvider;
    }

    clearCache(): void {
        this.cacheProvider?.clear();
    }

    private resolveTimeout(options?: RequestOptions<any>, fallbackMs?: number): number | undefined {
        const candidate = options?.timeoutMs !== undefined ? options.timeoutMs : this.defaultTimeoutMs;
        if (candidate === 0) {
            return undefined;
        }
        if (typeof candidate === "number" && Number.isFinite(candidate) && candidate > 0) {
            return candidate;
        }
        return fallbackMs;
    }

    private validateResponse<T>(data: unknown, url: string, options?: RequestOptions<T>): T {
        const validator = options?.validate ?? this.responseValidator;
        return validator ? validator(data, { url }) : (data as T);
    }

    private async runWithLifecycle<T>(
        ctx: IstanbulRequestContext,
        options: RequestOptions<T> | undefined,
        fetcher: () => Promise<T>,
    ): Promise<T> {
        const cacheMode: CacheMode = options?.cache ?? "default";
        const startedAt = Date.now();

        this.logger?.debug?.("İstek başlatıldı", { operation: ctx.operation, url: ctx.url, cacheMode });
        await this.interceptors?.onRequest?.(ctx);

        try {
            if (this.cacheProvider && ctx.cacheKey && cacheMode === "default") {
                const cached = await this.cacheProvider.get<T>(ctx.cacheKey);
                if (cached !== undefined) {
                    const durationMs = Date.now() - startedAt;
                    this.logger?.debug?.("Önbellekten yanıt döndü", {
                        operation: ctx.operation,
                        url: ctx.url,
                        durationMs,
                    });
                    await this.interceptors?.onResponse?.({
                        ...ctx,
                        durationMs,
                        fromCache: true,
                    });
                    return cached;
                }
            }

            const result = this.retryConfig
                ? await executeWithRetry(fetcher, this.retryConfig, options?.signal)
                : await fetcher();

            if (this.cacheProvider && ctx.cacheKey && cacheMode !== "no-cache") {
                await this.cacheProvider.set(ctx.cacheKey, result);
            }

            const durationMs = Date.now() - startedAt;
            this.logger?.info?.("İstek tamamlandı", { operation: ctx.operation, url: ctx.url, durationMs });
            await this.interceptors?.onResponse?.({
                ...ctx,
                durationMs,
                fromCache: false,
            });
            return result;
        } catch (error) {
            const durationMs = Date.now() - startedAt;
            this.logger?.error?.("İstek başarısız", {
                operation: ctx.operation,
                url: ctx.url,
                durationMs,
                error: error instanceof Error ? error.message : String(error),
            });
            await this.interceptors?.onError?.({
                ...ctx,
                durationMs,
                error,
            });
            throw error;
        }
    }

    async fetchRaw(url: string, init?: RequestInit, options?: RequestOptions<any>): Promise<Response> {
        const timeoutMs = this.resolveTimeout(options);
        const externalSignal = options?.signal ?? init?.signal ?? undefined;

        if (externalSignal?.aborted) {
            throw new AbortError("İstek iptal edildi", { url, cause: externalSignal.reason });
        }

        const fetchFn: FetchLike =
            this.customFetch ?? ((input, reqInit) => (reqInit === undefined ? fetch(input) : fetch(input, reqInit)));

        if (!timeoutMs && !externalSignal) {
            try {
                return init ? await fetchFn(url, init) : await fetchFn(url);
            } catch (error) {
                if (error instanceof IstanbulError) {
                    throw error;
                }
                if (isAbortError(error)) {
                    throw new AbortError("İstek iptal edildi", { url, cause: error });
                }
                throw new NetworkError(error instanceof Error ? error.message : String(error), { url, cause: error });
            }
        }

        const controller = new AbortController();
        let timedOut = false;
        let timer: ReturnType<typeof setTimeout> | undefined;

        const onExternalAbort = () => {
            controller.abort(externalSignal?.reason);
        };

        if (externalSignal) {
            externalSignal.addEventListener("abort", onExternalAbort, { once: true });
        }

        if (timeoutMs) {
            timer = setTimeout(() => {
                timedOut = true;
                controller.abort();
            }, timeoutMs);
        }

        try {
            return await fetchFn(url, {
                ...(init ?? {}),
                signal: controller.signal,
            });
        } catch (error) {
            if (timedOut && timeoutMs) {
                throw new TimeoutError(timeoutMs, { url, cause: error });
            }
            if (externalSignal?.aborted || isAbortError(error)) {
                throw new AbortError("İstek iptal edildi", { url, cause: error });
            }
            if (error instanceof IstanbulError) {
                throw error;
            }
            throw new NetworkError(error instanceof Error ? error.message : String(error), { url, cause: error });
        } finally {
            if (timer !== undefined) {
                clearTimeout(timer);
            }
            if (externalSignal) {
                externalSignal.removeEventListener("abort", onExternalAbort);
            }
        }
    }

    /**
     * İBB REST servislerinden (İSPARK, Metro İstanbul, Hava Kalitesi, TKM vb.) JSON veri çeker.
     */
    async get<T = any>(path: string, params?: QueryParams, options?: RequestOptions<T>): Promise<T> {
        const normalizedPath = assertSafeRelativePath(path, "istek yolu");
        const query = new URLSearchParams();
        if (params) {
            for (const key of Object.keys(params).sort()) {
                const value = params[key];
                if (value !== undefined && value !== null) {
                    query.append(key, String(value));
                }
            }
        }
        const qs = query.toString();
        const url = qs
            ? `${this.baseUrl}${normalizedPath}${normalizedPath.includes("?") ? "&" : "?"}${qs}`
            : `${this.baseUrl}${normalizedPath}`;
        const cacheKey = `GET:${url}`;

        return this.runWithLifecycle({ url, operation: "get", cacheKey }, options, async () => {
            const res = await this.fetchRaw(url, undefined, options);
            if (!res.ok) {
                throw createHttpApiError(res, `API response error: ${res.status}`, url);
            }
            const data = await res.json();
            return this.validateResponse<T>(data, url, options);
        });
    }

    /**
     * İBB REST servislerine JSON gövdeli POST isteği gönderir.
     */
    async post<T = any>(path: string, body: unknown = {}, options?: RequestOptions<T>): Promise<T> {
        const normalizedPath = assertSafeRelativePath(path, "istek yolu");
        const url = `${this.baseUrl}${normalizedPath}`;
        const serializedBody = JSON.stringify(body ?? {});
        const cacheKey = `POST:${url}:${serializedBody}`;

        return this.runWithLifecycle({ url, operation: "post", cacheKey }, options, async () => {
            const res = await this.fetchRaw(
                url,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: serializedBody,
                },
                options,
            );
            if (!res.ok) {
                throw createHttpApiError(res, `API response error: ${res.status}`, url);
            }
            const data = await res.json();
            return this.validateResponse<T>(data, url, options);
        });
    }

    /**
     * İETT gibi İBB SOAP/ASMX servislerini çağırır ve JSON string dönen sonucu ayrıştırır.
     */
    async postSOAP<T = any>(
        servicePath: string,
        methodName: string,
        params: QueryParams = {},
        options?: RequestOptions<T>,
    ): Promise<T> {
        const normalizedPath = assertSafeRelativePath(servicePath, "SOAP servis yolu");
        const url = `${this.baseUrl}${normalizedPath}`;
        const envelope = buildSoapEnvelope(methodName, params);
        const sortedParams = Object.keys(params)
            .sort()
            .reduce<Record<string, string | number | boolean>>((acc, key) => {
                const val = params[key];
                if (val !== undefined && val !== null) {
                    acc[key] = val;
                }
                return acc;
            }, {});
        const cacheKey = `SOAP:${url}:${methodName}:${JSON.stringify(sortedParams)}`;

        return this.runWithLifecycle({ url, operation: "soap", cacheKey }, options, async () => {
            const res = await this.fetchRaw(
                url,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "text/xml; charset=utf-8",
                        SOAPAction: `"http://tempuri.org/${methodName}"`,
                    },
                    body: envelope,
                },
                options,
            );
            if (!res.ok) {
                throw createHttpApiError(res, `SOAP response error: ${res.status}`, url);
            }
            const xml = await res.text();
            const parsed = extractSoapJsonResult<T>(xml, methodName, url);
            return this.validateResponse<T>(parsed, url, options);
        });
    }

    /**
     * İBB Açık Veri Portalı (CKAN v3) API'sinden veri çeker.
     */
    async getCKAN<T = any>(action: string, params: Record<string, any> = {}, options?: RequestOptions<T>): Promise<T> {
        const cleanAction = assertSafeRelativePath(action, "CKAN aksiyonu");
        const queryParams = new URLSearchParams();

        for (const key of Object.keys(params).sort()) {
            const value = params[key];
            if (value !== undefined && value !== null) {
                if (typeof value === "object") {
                    queryParams.append(key, JSON.stringify(value));
                } else {
                    queryParams.append(key, String(value));
                }
            }
        }

        const qs = queryParams.toString();
        const url = qs ? `${this.ckanBaseUrl}${cleanAction}?${qs}` : `${this.ckanBaseUrl}${cleanAction}`;
        const cacheKey = `CKAN:${url}`;

        return this.runWithLifecycle({ url, operation: "ckan", cacheKey }, options, async () => {
            let rawResult: unknown;
            if (!isBrowserEnv() || this.browserTransport === "fetch") {
                rawResult = await this.getCKANWithFetch<T>(url, options);
            } else if (this.browserTransport === "fetch-first") {
                try {
                    rawResult = await this.getCKANWithFetch<T>(url, options);
                } catch (error) {
                    if (error instanceof NetworkError) {
                        rawResult = await this.getCKANWithJsonp<T>(url, options);
                    } else {
                        throw error;
                    }
                }
            } else {
                rawResult = await this.getCKANWithJsonp<T>(url, options);
            }

            return this.validateResponse<T>(rawResult, url, options);
        });
    }

    private async getCKANWithJsonp<T>(url: string, options?: RequestOptions<T>): Promise<T> {
        const timeoutMs = this.resolveTimeout(options, 10_000);
        const data = await fetchJsonpSafe<any>(url, {
            callbackParam: "callback",
            timeoutMs,
            signal: options?.signal,
        });

        if (data && typeof data === "object" && data.success) {
            return data.result as T;
        }
        throw new IstanbulError(`JSONP Hatası: ${data?.error?.message || "API verisi alınamadı"}`, {
            code: "CKAN_ERROR",
            url,
        });
    }

    private async getCKANWithFetch<T>(url: string, options?: RequestOptions<T>): Promise<T> {
        let res: Response;
        try {
            res = await this.fetchRaw(url, undefined, options);
        } catch (error) {
            if (error instanceof NetworkError) {
                throw new NetworkError(`CKAN Hatası: ${error.message}`, { url, cause: error.cause ?? error });
            }
            throw error;
        }

        if (!res.ok) {
            throw createHttpApiError(res, `CKAN Hatası: CKAN API response error: ${res.status}`, url);
        }

        let data: any;
        try {
            data = await res.json();
        } catch (error) {
            throw new IstanbulError(`CKAN Hatası: ${error instanceof Error ? error.message : "JSON çözümlenemedi"}`, {
                code: "CKAN_PARSE_ERROR",
                url,
                cause: error,
            });
        }

        if (data && typeof data === "object" && data.success) {
            return data.result as T;
        }
        throw new IstanbulError(`CKAN Hatası: ${data?.error?.message || "API verisi alınamadı"}`, {
            code: "CKAN_ERROR",
            url,
        });
    }

    /**
     * CKAN dump endpoint'inden tüm veriyi JSON formatında çeker.
     */
    async getCKANDump<T = any>(resourceId: string, options?: RequestOptions<T>): Promise<T> {
        const trimmed = resourceId.trim();
        if (!trimmed) {
            throw new ValidationError("Geçersiz veya boş resourceId.", ["resourceId: boş olamaz"]);
        }
        const cleanId = encodeURIComponent(trimmed);
        const url = `${this.ckanDumpBaseUrl}${cleanId}?format=json`;
        const cacheKey = `DUMP:${url}`;

        return this.runWithLifecycle({ url, operation: "dump", cacheKey }, options, async () => {
            const res = await this.fetchRaw(url, undefined, options);
            if (!res.ok) {
                throw createHttpApiError(res, `CKAN Dump Hatası: CKAN Dump API response error: ${res.status}`, url);
            }
            const data = (await res.json()) as T;
            return this.validateResponse<T>(data, url, options);
        });
    }

    /**
     * CSV dosyasını çeker ve parse eder.
     */
    async getCSV<T = Record<string, string>>(
        url: string,
        delimiter = ";",
        options?: CsvRequestOptions<T[]>,
    ): Promise<T[]> {
        const stringColsKey = options?.stringColumns ? [...options.stringColumns].sort().join(",") : "";
        const cacheKey = `CSV:${url}:${delimiter}:${options?.parseNumbers ?? true}:${stringColsKey}`;

        return this.runWithLifecycle({ url, operation: "csv", cacheKey }, options, async () => {
            const res = await this.fetchRaw(url, undefined, options);
            if (!res.ok) {
                throw createHttpApiError(res, `CSV API response error: ${res.status}`, url);
            }
            const text = await res.text();
            const parsed = parseCsvRecords<T>(text, delimiter, options);
            return this.validateResponse<T[]>(parsed, url, options);
        });
    }
}
