import { IstanbulClient, RequestOptions } from "../client.js";

export interface TrafikIndeksi {
    /** İstanbul genel trafik yoğunluk indeksi (0-100) */
    TI: number;
    /** Anadolu yakası trafik yoğunluk indeksi (0-100) */
    TI_An: number;
    /** Avrupa yakası trafik yoğunluk indeksi (0-100) */
    TI_Av: number;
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
    };
}
