import { IstanbulClient, RequestOptions } from "../client.js";

export interface HavaKalitesiIstasyon {
    Id: string;
    Name: string;
    Adress?: string;
    Location?: string;
}

export interface HavaKalitesiOlcum {
    ReadTime: string;
    Concentration?: {
        PM10?: number | null;
        SO2?: number | null;
        O3?: number | null;
        NO2?: number | null;
        CO?: number | null;
    };
    AQI?: {
        PM10?: number | null;
        SO2?: number | null;
        O3?: number | null;
        NO2?: number | null;
        CO?: number | null;
        AQIIndex?: number | null;
        ContaminantParameter?: string | null;
        State?: string | null;
        Color?: string | null;
    };
    [key: string]: unknown;
}

export function havaKalitesi(client: IstanbulClient) {
    return {
        /**
         * İstanbul genelindeki İBB hava kalitesi ölçüm istasyonlarını listeler.
         */
        getIstasyonlar(requestOptions?: RequestOptions<HavaKalitesiIstasyon[]>): Promise<HavaKalitesiIstasyon[]> {
            return client.get<HavaKalitesiIstasyon[]>(
                "havakalitesi/OpenDataPortalHandler/GetAQIStations",
                undefined,
                requestOptions,
            );
        },

        /**
         * Belirli bir istasyonun tarih aralığındaki hava kalitesi (AQI ve kirletici) ölçümlerini döndürür.
         * @param stationId İstasyon UUID'si
         * @param startDate Başlangıç tarihi (örn. "28.12.2026 00:00:00")
         * @param endDate Bitiş tarihi (örn. "29.12.2026 00:00:00")
         */
        getIstasyonVerisi(
            stationId: string,
            startDate: string,
            endDate: string,
            requestOptions?: RequestOptions<HavaKalitesiOlcum[]>,
        ): Promise<HavaKalitesiOlcum[]> {
            return client.get<HavaKalitesiOlcum[]>(
                "havakalitesi/OpenDataPortalHandler/GetAQIByStationId",
                {
                    StationId: stationId,
                    StartDate: startDate,
                    EndDate: endDate,
                },
                requestOptions,
            );
        },
    };
}
