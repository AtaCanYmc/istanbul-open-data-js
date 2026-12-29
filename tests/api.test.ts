import { afterEach, describe, expect, it, vi } from "vitest";
import { IstanbulAPI, IstanbulClient, buildSoapEnvelope, extractSoapJsonResult, toGeoJSON } from "../src/index.js";
import { getEndpoints } from "../src/mcp/index.js";

function mockJsonResponse(body: unknown, status = 200) {
    return {
        ok: status >= 200 && status < 300,
        status,
        headers: new Headers(),
        json: vi.fn().mockResolvedValue(body),
        text: vi.fn().mockResolvedValue(typeof body === "string" ? body : JSON.stringify(body)),
    } as unknown as Response;
}

function mockSoapResponse(methodName: string, payload: unknown, status = 200) {
    const escaped = JSON.stringify(payload).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const xml =
        `<?xml version="1.0" encoding="utf-8"?>` +
        `<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/">` +
        `<soap:Body><${methodName}Response xmlns="http://tempuri.org/">` +
        `<${methodName}Result>${escaped}</${methodName}Result>` +
        `</${methodName}Response></soap:Body></soap:Envelope>`;
    return mockJsonResponse(xml, status);
}

describe("IstanbulClient ve Endpoint Modülleri", () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it("İSPARK otoparklarını ve detaylarını çeker", async () => {
        const fetchMock = vi
            .fn()
            .mockResolvedValueOnce(
                mockJsonResponse([
                    {
                        parkID: 3068,
                        parkName: "15 Temmuz Şehitler Meydanı",
                        lat: "41.0246",
                        lng: "29.0915",
                        capacity: 1029,
                        emptyCapacity: 503,
                        workHours: "24 Saat",
                        parkType: "KAPALI OTOPARK",
                        freeTime: 15,
                        district: "ÜMRANİYE",
                        isOpen: 1,
                    },
                ]),
            )
            .mockResolvedValueOnce(mockJsonResponse([{ parkID: 3068, parkName: "15 Temmuz Şehitler Meydanı" }]));

        const api = new IstanbulAPI({ fetch: fetchMock });
        const parks = await api.ispark.getParklar();
        const detail = await api.ispark.getParkDetay(3068);

        expect(parks).toHaveLength(1);
        expect(parks[0].parkID).toBe(3068);
        expect(detail[0].parkID).toBe(3068);
        expect(fetchMock).toHaveBeenNthCalledWith(1, "https://api.ibb.gov.tr/ispark/Park");
        expect(fetchMock).toHaveBeenNthCalledWith(2, "https://api.ibb.gov.tr/ispark/ParkDetay?id=3068");
    });

    it("Metro İstanbul, Hava Kalitesi ve TKM Trafik uçlarını çağırır", async () => {
        const fetchMock = vi
            .fn()
            .mockResolvedValueOnce(mockJsonResponse({ Success: true, Error: null, Data: [{ Id: 1, Name: "M2" }] }))
            .mockResolvedValueOnce(
                mockJsonResponse({ Success: true, Error: null, Data: [{ Id: 20, Name: "YENIKAPI" }] }),
            )
            .mockResolvedValueOnce(
                mockJsonResponse([{ Id: "st-1", Name: "Maslak", Location: "POINT (29.0245 41.1000)" }]),
            )
            .mockResolvedValueOnce(mockJsonResponse([{ ReadTime: "2026-12-29T00:00:00" }]))
            .mockResolvedValueOnce(mockJsonResponse({ TI: 51, TI_An: 56, TI_Av: 49 }));

        const api = new IstanbulAPI({ fetch: fetchMock });

        const lines = await api.metro.getHatlar();
        const stations = await api.metro.getIstasyonlar();
        const aqiStations = await api.havaKalitesi.getIstasyonlar();
        const aqiData = await api.havaKalitesi.getIstasyonVerisi("st-1", "28.12.2026 00:00:00", "29.12.2026 00:00:00");
        const traffic = await api.trafik.getTrafikIndeksi();

        expect(lines.Data[0].Name).toBe("M2");
        expect(stations.Data[0].Name).toBe("YENIKAPI");
        expect(aqiStations[0].Name).toBe("Maslak");
        expect(aqiData).toHaveLength(1);
        expect(traffic.TI).toBe(51);
    });

    it("İETT SOAP uçlarını çağırır ve JSON içeriğini ayrıştırır", async () => {
        const fetchMock = vi
            .fn()
            .mockResolvedValueOnce(
                mockSoapResponse("GetFiloAracKonum_json", [
                    { kapino: "A-001", boylam: "29.01", enlem: "41.02", hatkodu: "500T" },
                ]),
            )
            .mockResolvedValueOnce(
                mockSoapResponse("GetDuyurular_json", [{ HATKODU: "500T", MESAJ: "Güzergah değişikliği" }]),
            );

        const api = new IstanbulAPI({ fetch: fetchMock });
        const vehicles = await api.iett.getFiloAracKonumlari();
        const announcements = await api.iett.getDuyurular();

        expect(vehicles[0].kapino).toBe("A-001");
        expect(announcements[0].HATKODU).toBe("500T");
        expect(fetchMock).toHaveBeenCalledWith(
            "https://api.ibb.gov.tr/iett/FiloDurum/SeferGerceklesme.asmx",
            expect.objectContaining({
                method: "POST",
                headers: expect.objectContaining({
                    SOAPAction: '"http://tempuri.org/GetFiloAracKonum_json"',
                }),
            }),
        );
    });

    it("CKAN araması ve CKANQueryBuilder ile sorgu çalıştırır", async () => {
        const fetchMock = vi
            .fn()
            .mockResolvedValueOnce(
                mockJsonResponse({ success: true, result: { count: 1, results: [{ name: "ispark" }] } }),
            )
            .mockResolvedValueOnce(
                mockJsonResponse({
                    success: true,
                    result: { resource_id: "res-1", records: [{ _id: 1, ILCE: "KADIKÖY" }], total: 1, limit: 5 },
                }),
            );

        const api = new IstanbulAPI({ fetch: fetchMock });
        const search = await api.ckan.searchPackages("ispark");
        const ds = await api.ckan.query("res-1").where("ILCE", "KADIKÖY").limit(5).execute();

        expect(search.count).toBe(1);
        expect(ds.records[0].ILCE).toBe("KADIKÖY");
    });

    it("Path traversal ve SSRF yollarını engeller", async () => {
        const client = new IstanbulClient({ fetch: vi.fn() });
        await expect(client.get("../secret")).rejects.toThrow("Geçersiz veya güvensiz");
        await expect(client.get("https://evil.example/data")).rejects.toThrow("Geçersiz veya güvensiz");
        await expect(client.getCKAN("../action")).rejects.toThrow("Geçersiz veya güvensiz");
    });

    it("Önbellek açıkken aynı isteği tekrar fetch etmez", async () => {
        const fetchMock = vi.fn().mockResolvedValue(mockJsonResponse({ TI: 42, TI_An: 40, TI_Av: 44 }));
        const api = new IstanbulAPI({ fetch: fetchMock, cache: true });

        const first = await api.trafik.getTrafikIndeksi();
        const second = await api.trafik.getTrafikIndeksi();

        expect(first.TI).toBe(42);
        expect(second.TI).toBe(42);
        expect(fetchMock).toHaveBeenCalledTimes(1);

        api.clearCache();
        await api.trafik.getTrafikIndeksi();
        expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    it("GeoJSON dönüştürücü İSPARK ve Hava Kalitesi WKT POINT formatlarını destekler", () => {
        const fc = toGeoJSON([
            { parkID: 1, lat: "41.0246", lng: "29.0915" },
            { Id: "aqi-1", Name: "Maslak", Location: "POINT (29.0245 41.1000)" },
        ]);

        expect(fc.type).toBe("FeatureCollection");
        expect(fc.features).toHaveLength(2);
        expect(fc.features[0].geometry.coordinates).toEqual([29.0915, 41.0246]);
        expect(fc.features[1].geometry.coordinates).toEqual([29.0245, 41.1]);
    });

    it("SOAP yardımcıları XML kaçışını ve fault hatalarını doğru işler", () => {
        const env = buildSoapEnvelope("GetHat_json", { HatKodu: "500T&1" });
        expect(env).toContain("<HatKodu>500T&amp;1</HatKodu>");

        expect(() =>
            extractSoapJsonResult(
                "<soap:Envelope><soap:Body><soap:Fault><faultstring>Yetkisiz</faultstring></soap:Fault></soap:Body></soap:Envelope>",
                "GetHat_json",
            ),
        ).toThrow("SOAP Hatası: Yetkisiz");
    });

    it("MCP getEndpoints tüm ad alanlarını keşfeder ve dahili alanları gizler", () => {
        const api = new IstanbulAPI({ fetch: vi.fn() });
        const endpoints = getEndpoints(api);

        expect(endpoints).toContain("ispark.getParklar");
        expect(endpoints).toContain("metro.getHatlar");
        expect(endpoints).toContain("iett.getFiloAracKonumlari");
        expect(endpoints).toContain("havaKalitesi.getIstasyonlar");
        expect(endpoints).toContain("trafik.getTrafikIndeksi");
        expect(endpoints).toContain("ckan.searchPackages");
        expect(endpoints.some((e) => e.startsWith("client."))).toBe(false);
    });
});
