import { AbortError, ApiError, isAbortError, NetworkError, TimeoutError, ValidationError } from "../errors/index.js";

export interface RetryConfig {
    /** Azami deneme adedi (varsayılan: 3, 0 ise yeniden deneme kapalı) */
    retries?: number;
    /** İlk bekleme süresi milisaniye (varsayılan: 300 ms) */
    baseDelayMs?: number;
    /** En fazla bekleme süresi milisaniye (varsayılan: 3000 ms) */
    maxDelayMs?: number;
    /** Yeniden denenecek HTTP durum kodları (varsayılan: [408, 429, 500, 502, 503, 504]) */
    statusCodes?: number[];
    /** Jitter (rastgele bekleme sapması) eklensin mi? (varsayılan: true) */
    jitter?: boolean;
    /** HTTP Retry-After başlığı için azami bekleme tavanı (varsayılan: 60000 ms) */
    maxRetryAfterMs?: number;
}

export const DEFAULT_RETRY_CONFIG: Required<RetryConfig> = {
    retries: 3,
    baseDelayMs: 300,
    maxDelayMs: 3000,
    statusCodes: [408, 429, 500, 502, 503, 504],
    jitter: true,
    maxRetryAfterMs: 60_000,
};

export function parseRetryAfter(
    headerValue: string | null | undefined,
    nowMs: number = Date.now(),
): number | undefined {
    if (typeof headerValue !== "string") {
        return undefined;
    }

    const trimmed = headerValue.trim();
    if (!trimmed) {
        return undefined;
    }

    if (/^\d+$/.test(trimmed)) {
        const seconds = Number(trimmed);
        if (Number.isSafeInteger(seconds) && seconds >= 0) {
            return seconds * 1000;
        }
        return undefined;
    }

    if (!/[a-zA-Z]/.test(trimmed)) {
        return undefined;
    }
    const parsedTimestamp = Date.parse(trimmed);
    if (!Number.isNaN(parsedTimestamp)) {
        return Math.max(0, parsedTimestamp - nowMs);
    }

    return undefined;
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
    if (signal?.aborted) {
        return Promise.reject(new AbortError("İstek bekleme sırasında iptal edildi", { cause: signal.reason }));
    }

    return new Promise((resolve, reject) => {
        const onAbort = () => {
            clearTimeout(timer);
            reject(new AbortError("İstek bekleme sırasında iptal edildi", { cause: signal?.reason }));
        };

        const timer = setTimeout(() => {
            signal?.removeEventListener("abort", onAbort);
            resolve();
        }, ms);

        signal?.addEventListener("abort", onAbort, { once: true });
    });
}

export function calculateBackoff(
    attempt: number,
    config: Pick<Required<RetryConfig>, "baseDelayMs" | "maxDelayMs" | "jitter">,
): number {
    const safeAttempt = Math.max(1, Math.min(20, attempt));
    const baseDelay = Math.max(0, config.baseDelayMs);
    const maxDelay = Math.max(baseDelay, config.maxDelayMs);
    const exponential = Math.min(maxDelay, baseDelay * Math.pow(2, safeAttempt - 1));
    if (!config.jitter) {
        return exponential;
    }
    return Math.floor(Math.random() * exponential);
}

export function isRetryableError(error: any, retryStatusCodes: number[]): boolean {
    if (!error) return false;

    if (isAbortError(error) || error instanceof ValidationError) {
        return false;
    }

    if (error instanceof ApiError) {
        return retryStatusCodes.includes(error.status);
    }

    if (error instanceof TimeoutError || error instanceof NetworkError) {
        return true;
    }

    if (typeof error.status === "number") {
        return retryStatusCodes.includes(error.status);
    }

    const message = String(error.message ?? "");
    for (const code of retryStatusCodes) {
        if (new RegExp(`\\b${code}\\b`).test(message)) {
            return true;
        }
    }

    const transientPhrases = [
        "network",
        "timeout",
        "econnreset",
        "econnrefused",
        "etimedout",
        "fetch failed",
        "failed to fetch",
    ];

    const lower = message.toLowerCase();
    return transientPhrases.some((phrase) => lower.includes(phrase));
}

export async function executeWithRetry<T>(
    operation: () => Promise<T>,
    customConfig?: RetryConfig | boolean,
    signal?: AbortSignal,
): Promise<T> {
    if (signal?.aborted) {
        throw new AbortError("İstek başlatılmadan iptal edildi", { cause: signal.reason });
    }

    if (customConfig === false) {
        return operation();
    }

    const config: Required<RetryConfig> = {
        ...DEFAULT_RETRY_CONFIG,
        ...(typeof customConfig === "object" ? customConfig : {}),
    };

    const maxRetries = Math.max(0, Math.min(10, typeof config.retries === "number" ? config.retries : 3));
    if (maxRetries <= 0) {
        return operation();
    }

    const maxRetryAfterMs =
        typeof config.maxRetryAfterMs === "number" &&
        Number.isFinite(config.maxRetryAfterMs) &&
        config.maxRetryAfterMs >= 0
            ? config.maxRetryAfterMs
            : DEFAULT_RETRY_CONFIG.maxRetryAfterMs;

    let lastError: any;
    for (let attempt = 1; attempt <= maxRetries + 1; attempt++) {
        if (signal?.aborted) {
            throw new AbortError("İstek iptal edildi", { cause: signal.reason });
        }

        try {
            return await operation();
        } catch (error: any) {
            lastError = error;
            if (attempt > maxRetries || !isRetryableError(error, config.statusCodes)) {
                throw error;
            }

            let delayMs: number;
            if (
                error instanceof ApiError &&
                typeof error.retryAfterMs === "number" &&
                Number.isFinite(error.retryAfterMs)
            ) {
                delayMs = Math.min(Math.max(0, error.retryAfterMs), maxRetryAfterMs);
            } else {
                delayMs = calculateBackoff(attempt, config);
            }

            if (delayMs > 0) {
                await sleep(delayMs, signal);
            }
        }
    }

    throw lastError;
}
