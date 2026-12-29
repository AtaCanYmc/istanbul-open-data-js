import { describe, expect, it } from "vitest";
import { ApiError, IstanbulAPI, createMockClient, extractCoordinates } from "../src/index.js";
import { getEndpoints } from "../src/mcp/index.js";

describe("Yeni Eklenen İBB Uç Noktaları ve client.post Testleri", () => {
    it("IstanbulClient.post JSON gövde gönderir, önbellekler ve HTTP hatalarını ApiError olarak fırlatır", async () => {
        const { client, calls } = createMockClient(
            [
                {
                    match: "MetroIstanbul/api/MetroMobile/V2/GetTimeTable",
                    response: { json: { Success: true, Data: [] } },
                },
                { match: "bad-post", response: { status: 500, json: { error: "fail" } } },
            ],
            { cache: true },
        );

        const r1 = await client.post("MetroIstanbul/api/MetroMobile/V2/GetTimeTable", { BoardingStationId: 20 });
        const r2 = await client.post("MetroIstanbul/api/MetroMobile/V2/GetTimeTable", { BoardingStationId: 20 });
        expect(r1).toEqual(r2);
        expect(calls).toHaveLength(1);
        expect(calls[0].init?.method).toBe("POST");

        await expect(client.post("bad-post")).rejects.toBeInstanceOf(ApiError);
        await expect(client.post("../evil")).rejects.toThrow("Geçersiz veya güvensiz");
    });

    it("Trafik geçmiş indeksi ve sinyalize kavşaklar uçlarını çağırır", async () => {
        const { fetch, calls } = createMockClient([
            {
                match: "TrafficIndexHistory/2/1H",
                response: { json: [{ TrafficIndex: 55, TrafficIndexDate: "2026-12-29T12:00:00" }] },
            },
            {
                match: "TrafficIndexHistory/1/5M",
                response: { json: [{ TrafficIndex: 60, TrafficIndexDate: "2026-12-29T13:00:00" }] },
            },
            {
                match: "web/api/junction",
                response: {
                    json: [{ JunctionNo: 2001, JunctionName: "AVCILAR İETT", XCoord: "28.7238", YCoord: "40.9863" }],
                },
            },
        ]);

        const api = new IstanbulAPI({ fetch });
        expect((await api.trafik.getTrafikIndeksiGecmisi())[0].TrafficIndex).toBe(60);
        expect((await api.trafik.getTrafikIndeksiGecmisi(2, "1H"))[0].TrafficIndex).toBe(55);
        const junctions = await api.trafik.getSinyalizeKavsaklar();
        expect(junctions[0].JunctionNo).toBe(2001);
        expect(extractCoordinates(junctions[0])).toEqual([28.7238, 40.9863]);
        expect(calls).toHaveLength(3);
    });

    it("İSPARK İSBİKE istasyon durumlarını çeker", async () => {
        const { fetch } = createMockClient([
            {
                match: "ispark-bike/GetAllStationStatus",
                response: { json: { serviceCode: 0, serviceDesc: "İşlem Başarılı.", dataList: [{ adi: "Kadıköy" }] } },
            },
        ]);
        const api = new IstanbulAPI({ fetch });
        const res = await api.ispark.getIsbikeIstasyonlari();
        expect(res.serviceCode).toBe(0);
        expect(res.dataList[0].adi).toBe("Kadıköy");
    });

    it("İETT yeni SOAP uçlarını (garaj, bozuk satıh, kaza, akaryakıt) çağırır", async () => {
        const makeSoap = (method: string, payload: unknown) =>
            `<soap:Envelope><soap:Body><${method}Result>${JSON.stringify(payload)}</${method}Result></soap:Body></soap:Envelope>`;

        const { fetch } = createMockClient([
            {
                match: "HatDurakGuzergah.asmx",
                response: {
                    text: makeSoap("GetGaraj_json", [
                        { ID: 50002, GARAJ_ADI: "İKİTELLİ", GARAJ_KODU: "G_ISL1", KOORDINAT: "POINT (28.79 41.06)" },
                    ]),
                },
            },
            {
                match: "SeferGerceklesme.asmx",
                response: (_u, init) => {
                    const action = String((init?.headers as Record<string, string>)?.SOAPAction ?? "");
                    if (action.includes("GetBozukSatih_json")) {
                        return {
                            text: makeSoap("GetBozukSatih_json", [
                                { NMESAJID: 1, SMESAJMETNI: "BOZUK SATIH", NBOYLAM: 29.07, NENLEM: 41.01 },
                            ]),
                        };
                    }
                    return {
                        text: makeSoap("GetKazaLokasyon_json", [{ KAZASAAT: "12:00", BOYLAM: 28.8, ENLEM: 41.02 }]),
                    };
                },
            },
            {
                match: "AracOzellik.asmx",
                response: { text: makeSoap("GetAkarYakitToplamLitre_json", [{ Yil: 2024, Ay: 1, ToplamLitre: 1200 }]) },
            },
        ]);

        const api = new IstanbulAPI({ fetch });
        const garajlar = await api.iett.getGarajlar();
        const bozuk = await api.iett.getBozukSatihlar();
        const kazalar = await api.iett.getKazaLokasyonlari("2026-12-28");
        const yakit = await api.iett.getAkaryakitTuketimi(2024, 1);

        expect(garajlar[0].GARAJ_KODU).toBe("G_ISL1");
        expect(extractCoordinates(garajlar[0])).toEqual([28.79, 41.06]);
        expect(bozuk[0].NMESAJID).toBe(1);
        expect(extractCoordinates(bozuk[0])).toEqual([29.07, 41.01]);
        expect(kazalar[0].BOYLAM).toBe(28.8);
        expect(yakit[0].ToplamLitre).toBe(1200);
    });

    it("Metro İstanbul tüm yeni V2 GET ve POST uçlarını çağırır", async () => {
        const { fetch, calls } = createMockClient([
            { match: "MetroMobile/V2/", response: { json: { Success: true, Error: null, Data: [{ ok: true }] } } },
        ]);
        const api = new IstanbulAPI({ fetch });

        await api.metro.getHatIstasyonlari(1);
        await api.metro.getHatYonleri(1);
        await api.metro.getIstasyonYonleri(1, 20);
        await api.metro.getSeferSaatleri(20, 34, "2026-12-29T12:00:00");
        await api.metro.getSeferSaatleri(20, 34);
        await api.metro.getHizmetDurumlari();
        await api.metro.getDuyurular();
        await api.metro.getDuyurular("EN");
        await api.metro.getHaberler();
        await api.metro.getBiletFiyatlari();
        await api.metro.getProjeler();
        await api.metro.getRayliSistemGruplari();
        await api.metro.getHaritalar();
        await api.metro.getAdresler();
        await api.metro.getEtkinlikler();
        await api.metro.getSikcaSorulanSorular();
        await api.metro.getArizaliEkipmanlar();
        await api.metro.getArizaliEkipmanDetaylari("Asansör");
        await api.metro.getArizaTipleri();
        await api.metro.getTeknikNesneTurleri();

        expect(calls).toHaveLength(20);
        expect(calls.some((c) => c.url.endsWith("/GetStationById/1"))).toBe(true);
        expect(calls.some((c) => c.url.endsWith("/GetTimeTable") && c.init?.method === "POST")).toBe(true);
        expect(calls.some((c) => c.url.endsWith("/GetFaultyEquipmentDetails") && c.init?.method === "POST")).toBe(true);
    });

    it("CKAN yeni meta veri ve durum uçlarını çağırır ve MCP tüm yeni uçları otomatik keşfeder", async () => {
        const { fetch } = createMockClient([
            { match: "resource_show", response: { json: { success: true, result: { id: "r1", format: "CSV" } } } },
            {
                match: "organization_show",
                response: { json: { success: true, result: { name: "ibb", title: "İBB" } } },
            },
            { match: "group_show", response: { json: { success: true, result: { name: "ulasim" } } } },
            { match: "tag_show", response: { json: { success: true, result: { name: "metro" } } } },
            { match: "status_show", response: { json: { success: true, result: { site_title: "IMM" } } } },
        ]);

        const api = new IstanbulAPI({ fetch });
        expect((await api.ckan.getResource("r1")).format).toBe("CSV");
        expect((await api.ckan.getOrganization("ibb")).name).toBe("ibb");
        expect((await api.ckan.getGroup("ulasim")).name).toBe("ulasim");
        expect((await api.ckan.getTag("metro")).name).toBe("metro");
        expect((await api.ckan.getPortalStatus()).site_title).toBe("IMM");

        const endpoints = getEndpoints(api);
        expect(endpoints).toContain("trafik.getTrafikIndeksiGecmisi");
        expect(endpoints).toContain("trafik.getSinyalizeKavsaklar");
        expect(endpoints).toContain("ispark.getIsbikeIstasyonlari");
        expect(endpoints).toContain("iett.getGarajlar");
        expect(endpoints).toContain("metro.getSeferSaatleri");
        expect(endpoints).toContain("ckan.getPortalStatus");
    });
});
