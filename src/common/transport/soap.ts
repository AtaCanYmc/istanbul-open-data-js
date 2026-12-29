import { IstanbulError } from "../errors/index.js";

function escapeXml(value: string): string {
    return value
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&apos;");
}

function unescapeXml(value: string): string {
    return value
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&apos;/g, "'")
        .replace(/&amp;/g, "&");
}

/**
 * İETT ASMX servisleri için SOAP 1.1 istek zarfı üretir.
 */
export function buildSoapEnvelope(
    methodName: string,
    params: Record<string, string | number | boolean | null | undefined> = {},
    namespace = "http://tempuri.org/",
): string {
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(methodName)) {
        throw new IstanbulError(`Geçersiz SOAP metot adı: ${methodName}`, { code: "SOAP_ERROR" });
    }

    const paramTags = Object.entries(params)
        .filter(([, value]) => value !== undefined && value !== null)
        .map(([key, value]) => {
            if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) {
                throw new IstanbulError(`Geçersiz SOAP parametre adı: ${key}`, { code: "SOAP_ERROR" });
            }
            return `<${key}>${escapeXml(String(value))}</${key}>`;
        })
        .join("");

    return (
        `<?xml version="1.0" encoding="utf-8"?>` +
        `<soap:Envelope xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" ` +
        `xmlns:xsd="http://www.w3.org/2001/XMLSchema" ` +
        `xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/">` +
        `<soap:Body>` +
        `<${methodName} xmlns="${escapeXml(namespace)}">${paramTags}</${methodName}>` +
        `</soap:Body>` +
        `</soap:Envelope>`
    );
}

/**
 * SOAP XML yanıtından `<${methodName}Result>` içeriğini çıkarır.
 * İçerik JSON metni ise parse ederek döndürür.
 */
export function extractSoapJsonResult<T = any>(xml: string, methodName: string, url?: string): T {
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(methodName)) {
        throw new IstanbulError(`Geçersiz SOAP metot adı: ${methodName}`, { code: "SOAP_ERROR", url });
    }

    const faultMatch = xml.match(/<faultstring[^>]*>([\s\S]*?)<\/faultstring>/i);
    if (faultMatch) {
        throw new IstanbulError(`SOAP Hatası: ${unescapeXml(faultMatch[1].trim())}`, {
            code: "SOAP_FAULT",
            url,
        });
    }

    const resultTag = `${methodName}Result`;
    const selfClosingRegex = new RegExp(`<(?:[A-Za-z0-9_-]+:)?${resultTag}(?:\\s[^>]*)?/>`);
    if (selfClosingRegex.test(xml)) {
        return [] as unknown as T;
    }

    const regex = new RegExp(`<(?:[A-Za-z0-9_-]+:)?${resultTag}[^>]*>([\\s\\S]*?)</(?:[A-Za-z0-9_-]+:)?${resultTag}>`);
    const match = xml.match(regex);
    if (!match) {
        throw new IstanbulError(`SOAP yanıtında '${resultTag}' etiketi bulunamadı.`, {
            code: "SOAP_PARSE_ERROR",
            url,
        });
    }

    const rawContent = unescapeXml(match[1].trim());
    if (!rawContent) {
        return [] as unknown as T;
    }

    try {
        return JSON.parse(rawContent) as T;
    } catch (error) {
        throw new IstanbulError(
            `SOAP JSON ayrıştırma hatası: ${error instanceof Error ? error.message : String(error)}`,
            {
                code: "SOAP_JSON_PARSE_ERROR",
                url,
                cause: error,
            },
        );
    }
}
