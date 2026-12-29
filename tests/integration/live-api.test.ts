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

    it("TKM anlık trafik yoğunluk indeksini döndürür", async () => {
        const traffic = await api.trafik.getTrafikIndeksi();
        expect(typeof traffic.TI).toBe("number");
    });

    it("Metro İstanbul hatlarını döndürür", async () => {
        const res = await api.metro.getHatlar();
        expect(res.Success).toBe(true);
        expect(res.Data.length).toBeGreaterThan(0);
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
