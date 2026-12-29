import { IstanbulClient, RequestOptions } from "../client.js";

export interface TrafikIndeksi {
    /** İstanbul genel trafik yoğunluk indeksi (0-100) */
    TI: number;
    /** Anadolu yakası trafik yoğunluk indeksi (0-100) */
    TI_An: number;
    /** Avrupa yakası trafik yoğunluk indeksi (0-100) */
    TI_Av: number;
}

export interface TrafikIndeksiGecmisKaydi {
    TrafficIndex: number;
    TrafficIndexDate: string;
    [key: string]: unknown;
}

export interface SinyalizeKavsak {
    JunctionNo: number;
    JunctionName: string;
    XCoord: string;
    YCoord: string;
    [key: string]: unknown;
}

export function trafik(client: IstanbulClient) {
    return {
        /**
         * İBB Trafik Kontrol Merkezi (TKM) anlık trafik yoğunluk indeksini döndürür.
         */
        getTrafikIndeksi(requestOptions?: RequestOptions<TrafikIndeksi>): Promise<TrafikIndeksi> {
            return client.get<TrafikIndeksi>(
                "tkmservices/api/TrafficData/v1/TrafficIndex_Sc1_Cont",
                undefined,
                requestOptions,
            );
        },

        /**
         * Belirli gün sayısı ve periyot (örn. "5M", "1H") için geçmiş trafik yoğunluk indekslerini döndürür.
         */
        getTrafikIndeksiGecmisi(
            day = 1,
            period = "5M",
            requestOptions?: RequestOptions<TrafikIndeksiGecmisKaydi[]>,
        ): Promise<TrafikIndeksiGecmisKaydi[]> {
            const safeDay = encodeURIComponent(String(day));
            const safePeriod = encodeURIComponent(period);
            return client.get<TrafikIndeksiGecmisKaydi[]>(
                `tkmservices/api/TrafficData/v1/TrafficIndexHistory/${safeDay}/${safePeriod}`,
                undefined,
                requestOptions,
            );
        },

        /**
         * İstanbul genelindeki sinyalize kavşakların konum ve ad bilgilerini döndürür.
         */
        getSinyalizeKavsaklar(requestOptions?: RequestOptions<SinyalizeKavsak[]>): Promise<SinyalizeKavsak[]> {
            return client.get<SinyalizeKavsak[]>("web/api/junction", undefined, requestOptions);
        },
    };
}
