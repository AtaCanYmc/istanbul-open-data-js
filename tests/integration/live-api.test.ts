import { describe, expect, it } from "vitest";
import { IstanbulAPI, checkApiHealth } from "../../src/index.js";

const runLive = process.env.LIVE_API_TESTS === "1";

describe.skipIf(!runLive)("İBB Canlı API Entegrasyon Testleri", () => {
    const api = new IstanbulAPI({ timeoutMs: 15_000, retry: { retries: 2, baseDelayMs: 500 } });

    it("İBB CKAN portalı veri setlerini listeler", async () => {
        const packages = await api.ckan.listPackages({ limit: 5 });
        expect(Array.isArray(packages)).toBe(true);
        expect(packages.length).toBeGreaterThan(0);
    });

    it("İSPARK otopark listesini döndürür", async () => {
        const parks = await api.ispark.getParklar();
        expect(Array.isArray(parks)).toBe(true);
        expect(parks.length).toBeGreaterThan(0);
        expect(parks[0]).toHaveProperty("parkID");
    });

    it("TKM anlık ve geçmiş trafik yoğunluk indeksini ve sinyalize kavşakları döndürür", async () => {
        const traffic = await api.trafik.getTrafikIndeksi();
        expect(typeof traffic.TI).toBe("number");

        const history = await api.trafik.getTrafikIndeksiGecmisi(1, "5M");
        expect(Array.isArray(history)).toBe(true);
        expect(history.length).toBeGreaterThan(0);

        const junctions = await api.trafik.getSinyalizeKavsaklar();
        expect(Array.isArray(junctions)).toBe(true);
        expect(junctions.length).toBeGreaterThan(0);
    });

    it("Metro İstanbul hatları, bilet fiyatları ve hizmet durumlarını döndürür", async () => {
        const res = await api.metro.getHatlar();
        expect(res.Success).toBe(true);
        expect(res.Data.length).toBeGreaterThan(0);

        const prices = await api.metro.getBiletFiyatlari("TR");
        expect(prices.Success).toBe(true);
        expect(prices.Data.length).toBeGreaterThan(0);
    });

    it("İETT garaj listesini döndürür", async () => {
        const garages = await api.iett.getGarajlar();
        expect(Array.isArray(garages)).toBe(true);
        expect(garages.length).toBeGreaterThan(0);
    });

    it("Hava kalitesi istasyonlarını döndürür", async () => {
        const stations = await api.havaKalitesi.getIstasyonlar();
        expect(stations.length).toBeGreaterThan(0);
        expect(stations[0]).toHaveProperty("Name");
    });

    it("checkApiHealth canlı servislerde sağlıklı veya kısmi rapor üretir", async () => {
        const report = await checkApiHealth(api, undefined, { timeoutMs: 15_000 });
        expect(report.totalProbes).toBe(5);
        expect(report.unhealthy).toBe(0);
    });
});
