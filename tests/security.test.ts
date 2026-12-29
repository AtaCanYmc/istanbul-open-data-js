import { describe, expect, it, vi } from "vitest";
import { IstanbulClient, buildSoapEnvelope, parseCsvRecords } from "../src/index.js";

describe("Güvenlik Kontrolleri (SSRF, Path Traversal, SOAP Injection, CSV Prototype Pollution)", () => {
    it("get, postSOAP ve getCKAN yollarında path traversal ve harici şema enjeksiyonunu engeller", async () => {
        const client = new IstanbulClient({ fetch: vi.fn() });

        await expect(client.get("../../etc/passwd")).rejects.toThrow("Geçersiz veya güvensiz");
        await expect(client.get("http://169.254.169.254/latest/meta-data")).rejects.toThrow("Geçersiz veya güvensiz");
        await expect(client.postSOAP("../evil.asmx", "GetHat_json")).rejects.toThrow("Geçersiz veya güvensiz");
        await expect(client.postSOAP("https://evil.example/a.asmx", "GetHat_json")).rejects.toThrow(
            "Geçersiz veya güvensiz",
        );
        await expect(client.getCKAN("file:///etc/passwd")).rejects.toThrow("Geçersiz veya güvensiz");
    });

    it("buildSoapEnvelope geçersiz metot veya parametre adlarını reddeder", () => {
        expect(() => buildSoapEnvelope("GetHat><Evil")).toThrow("Geçersiz SOAP metot adı");
        expect(() => buildSoapEnvelope("GetHat_json", { "bad<tag": "1" })).toThrow("Geçersiz SOAP parametre adı");
    });

    it("CSV parser prototype pollution anahtarlarını atlar ve tırnaklı hücreleri güvenli ayrıştırır", () => {
        const csv = '\uFEFF__proto__;constructor;prototype;AD;SAYI\r\npolluted;bad;bad;"Taksim; Meydan";42\r\n';
        const rows = parseCsvRecords<Record<string, unknown>>(csv, ";");

        expect(rows).toHaveLength(1);
        expect(rows[0]).toEqual({ AD: "Taksim; Meydan", SAYI: 42 });
        expect(Object.prototype.hasOwnProperty.call(rows[0], "__proto__")).toBe(false);
        expect(Object.prototype.hasOwnProperty.call(rows[0], "constructor")).toBe(false);
        expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    });

    it("getCKANDump resourceId parametresini URL-encode eder", async () => {
        const fetchMock = vi.fn().mockResolvedValue({
            ok: true,
            status: 200,
            headers: new Headers(),
            json: vi.fn().mockResolvedValue({ records: [] }),
        } as unknown as Response);

        const client = new IstanbulClient({ fetch: fetchMock });
        await client.getCKANDump("../secret?x=1");

        expect(fetchMock).toHaveBeenCalledWith(
            "https://data.ibb.gov.tr/datastore/dump/..%2Fsecret%3Fx%3D1?format=json",
        );
    });
});
