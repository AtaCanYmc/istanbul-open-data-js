import { IstanbulClient, RequestOptions } from "../client.js";

export type MetroLanguage = "TR" | "EN" | "AR";

export interface MetroApiResponse<T> {
    Success: boolean;
    Error: unknown;
    Data: T;
}

export interface MetroHat {
    Id: number;
    Name: string;
    Content?: string;
    Color?: {
        Color_R: number;
        Color_G: number;
        Color_B: number;
    };
    FirstTime?: string;
    LastTime?: string;
    IsActive?: boolean;
    LongDescription?: string;
    [key: string]: unknown;
}

export interface MetroIstasyon {
    Id: number;
    Name: string;
    LineId: number;
    LineName: string;
    Description?: string;
    Order?: number;
    FunctionalCode?: string;
    DetailInfo?: Record<string, unknown>;
    [key: string]: unknown;
}

export interface MetroYon {
    LineId: number;
    LineName: string;
    DirectionId: number;
    DirectionName: string;
    DirectionValue?: number;
    [key: string]: unknown;
}

export interface MetroSeferTarifesi {
    BoardingStationId: number;
    BoardingStationName: string;
    LineId: number;
    LineName: string;
    FirstStationId?: number;
    FirstStation?: string;
    LastStationId?: number;
    LastStation?: string;
    TimeInfos?: {
        Day?: string;
        Times?: string[];
        [key: string]: unknown;
    }[];
    [key: string]: unknown;
}

export interface MetroHizmetDurumu {
    LineId: number;
    Description?: string;
    [key: string]: unknown;
}

export interface MetroDuyuru {
    Id: number;
    Title: string;
    Icon?: string;
    Content?: string;
    [key: string]: unknown;
}

export interface MetroHaber {
    Id: number;
    Title: string;
    Content?: string;
    [key: string]: unknown;
}

export interface MetroBiletFiyatiGrubu {
    Type: string;
    TicketPrices: {
        Name: string;
        Price: string;
        [key: string]: unknown;
    }[];
    [key: string]: unknown;
}

export interface MetroProje {
    Id: number;
    Name: string;
    Description?: string;
    [key: string]: unknown;
}

export interface MetroRayliSistemGrubu {
    Group: string;
    Name: string;
    Lines: Record<string, string>;
    [key: string]: unknown;
}

export interface MetroHarita {
    Id: number;
    Title: string;
    ENTtitle?: string;
    ARTitle?: string;
    [key: string]: unknown;
}

export interface MetroAdres {
    Title: string;
    Description?: string;
    Code?: string;
    [key: string]: unknown;
}

export interface MetroEtkinlik {
    Id: number;
    Title: string;
    Content?: string;
    [key: string]: unknown;
}

export interface MetroSSS {
    Id: number;
    Question: string;
    Answer: string;
    [key: string]: unknown;
}

export interface MetroKodAd {
    Code: string;
    Name: string;
    Group?: string;
    [key: string]: unknown;
}

export interface MetroArizaliEkipman {
    Code?: string;
    Group?: string;
    LineId?: number;
    LineName?: string;
    StationId?: number;
    StationName?: string;
    Location?: string;
    Type?: string;
    Date?: string;
    Description?: string;
    [key: string]: unknown;
}

const METRO_V2 = "MetroIstanbul/api/MetroMobile/V2";

export function metro(client: IstanbulClient) {
    return {
        /**
         * Metro İstanbul hat listesini ve genel hat bilgilerini döndürür.
         */
        getHatlar(
            requestOptions?: RequestOptions<MetroApiResponse<MetroHat[]>>,
        ): Promise<MetroApiResponse<MetroHat[]>> {
            return client.get<MetroApiResponse<MetroHat[]>>(`${METRO_V2}/GetLines`, undefined, requestOptions);
        },

        /**
         * Metro İstanbul istasyon listesini döndürür.
         */
        getIstasyonlar(
            requestOptions?: RequestOptions<MetroApiResponse<MetroIstasyon[]>>,
        ): Promise<MetroApiResponse<MetroIstasyon[]>> {
            return client.get<MetroApiResponse<MetroIstasyon[]>>(`${METRO_V2}/GetStations`, undefined, requestOptions);
        },

        /**
         * Belirli bir hat ID'sine ait istasyon listesini döndürür.
         */
        getHatIstasyonlari(
            lineId: number,
            requestOptions?: RequestOptions<MetroApiResponse<MetroIstasyon[]>>,
        ): Promise<MetroApiResponse<MetroIstasyon[]>> {
            return client.get<MetroApiResponse<MetroIstasyon[]>>(
                `${METRO_V2}/GetStationById/${encodeURIComponent(String(lineId))}`,
                undefined,
                requestOptions,
            );
        },

        /**
         * Belirli bir hat ID'sine ait yön bilgilerini döndürür.
         */
        getHatYonleri(
            lineId: number,
            requestOptions?: RequestOptions<MetroApiResponse<MetroYon[]>>,
        ): Promise<MetroApiResponse<MetroYon[]>> {
            return client.get<MetroApiResponse<MetroYon[]>>(
                `${METRO_V2}/GetDirectionById/${encodeURIComponent(String(lineId))}`,
                undefined,
                requestOptions,
            );
        },

        /**
         * Belirli bir hat ve istasyon için geçerli yön bilgilerini döndürür.
         */
        getIstasyonYonleri(
            lineId: number,
            stationId: number,
            requestOptions?: RequestOptions<MetroApiResponse<MetroYon[]>>,
        ): Promise<MetroApiResponse<MetroYon[]>> {
            return client.post<MetroApiResponse<MetroYon[]>>(
                `${METRO_V2}/GetDirectionsByLineIdAndStationId`,
                { LineId: lineId, StationId: stationId },
                requestOptions,
            );
        },

        /**
         * Belirli bir biniş istasyonu ve yön için sefer saatlerini döndürür.
         */
        getSeferSaatleri(
            boardingStationId: number,
            directionId: number,
            dateTime?: string,
            requestOptions?: RequestOptions<MetroApiResponse<MetroSeferTarifesi[]>>,
        ): Promise<MetroApiResponse<MetroSeferTarifesi[]>> {
            return client.post<MetroApiResponse<MetroSeferTarifesi[]>>(
                `${METRO_V2}/GetTimeTable`,
                {
                    BoardingStationId: boardingStationId,
                    DirectionId: directionId,
                    ...(dateTime ? { DateTime: dateTime } : {}),
                },
                requestOptions,
            );
        },

        /**
         * Metro İstanbul hatlarının güncel hizmet durumlarını döndürür.
         */
        getHizmetDurumlari(
            requestOptions?: RequestOptions<MetroApiResponse<MetroHizmetDurumu[]>>,
        ): Promise<MetroApiResponse<MetroHizmetDurumu[]>> {
            return client.get<MetroApiResponse<MetroHizmetDurumu[]>>(
                `${METRO_V2}/GetServiceStatuses`,
                undefined,
                requestOptions,
            );
        },

        /**
         * Dil bilgisine göre Metro İstanbul duyurularını döndürür (varsayılan: "TR").
         */
        getDuyurular(
            language: MetroLanguage = "TR",
            requestOptions?: RequestOptions<MetroApiResponse<MetroDuyuru[]>>,
        ): Promise<MetroApiResponse<MetroDuyuru[]>> {
            return client.get<MetroApiResponse<MetroDuyuru[]>>(
                `${METRO_V2}/GetAnnouncements/${encodeURIComponent(language)}`,
                undefined,
                requestOptions,
            );
        },

        /**
         * Dil bilgisine göre Metro İstanbul haberlerini döndürür (varsayılan: "TR").
         */
        getHaberler(
            language: MetroLanguage = "TR",
            requestOptions?: RequestOptions<MetroApiResponse<MetroHaber[]>>,
        ): Promise<MetroApiResponse<MetroHaber[]>> {
            return client.get<MetroApiResponse<MetroHaber[]>>(
                `${METRO_V2}/GetNews/${encodeURIComponent(language)}`,
                undefined,
                requestOptions,
            );
        },

        /**
         * Güncel bilet fiyat listesini döndürür (varsayılan: "TR").
         */
        getBiletFiyatlari(
            language: MetroLanguage = "TR",
            requestOptions?: RequestOptions<MetroApiResponse<MetroBiletFiyatiGrubu[]>>,
        ): Promise<MetroApiResponse<MetroBiletFiyatiGrubu[]>> {
            return client.get<MetroApiResponse<MetroBiletFiyatiGrubu[]>>(
                `${METRO_V2}/GetTicketPrice/${encodeURIComponent(language)}`,
                undefined,
                requestOptions,
            );
        },

        /**
         * Devam eden metro projelerini listeler.
         */
        getProjeler(
            requestOptions?: RequestOptions<MetroApiResponse<MetroProje[]>>,
        ): Promise<MetroApiResponse<MetroProje[]>> {
            return client.get<MetroApiResponse<MetroProje[]>>(`${METRO_V2}/GetLineProjects`, undefined, requestOptions);
        },

        /**
         * Raylı sistem hat gruplarını (Metro, Tramvay, Füniküler, Teleferik) döndürür.
         */
        getRayliSistemGruplari(
            requestOptions?: RequestOptions<MetroApiResponse<MetroRayliSistemGrubu[]>>,
        ): Promise<MetroApiResponse<MetroRayliSistemGrubu[]>> {
            return client.get<MetroApiResponse<MetroRayliSistemGrubu[]>>(
                `${METRO_V2}/GetRailwayGroups`,
                undefined,
                requestOptions,
            );
        },

        /**
         * Metro İstanbul ağ haritalarını döndürür.
         */
        getHaritalar(
            requestOptions?: RequestOptions<MetroApiResponse<MetroHarita[]>>,
        ): Promise<MetroApiResponse<MetroHarita[]>> {
            return client.get<MetroApiResponse<MetroHarita[]>>(`${METRO_V2}/GetMaps`, undefined, requestOptions);
        },

        /**
         * Dil bilgisine göre Metro İstanbul iletişim ve adres bilgilerini döndürür.
         */
        getAdresler(
            language: MetroLanguage = "TR",
            requestOptions?: RequestOptions<MetroApiResponse<MetroAdres[]>>,
        ): Promise<MetroApiResponse<MetroAdres[]>> {
            return client.get<MetroApiResponse<MetroAdres[]>>(
                `${METRO_V2}/GetAddresses/${encodeURIComponent(language)}`,
                undefined,
                requestOptions,
            );
        },

        /**
         * Metro İstanbul etkinlik listesini döndürür.
         */
        getEtkinlikler(
            requestOptions?: RequestOptions<MetroApiResponse<MetroEtkinlik[]>>,
        ): Promise<MetroApiResponse<MetroEtkinlik[]>> {
            return client.get<MetroApiResponse<MetroEtkinlik[]>>(
                `${METRO_V2}/GetActivities`,
                undefined,
                requestOptions,
            );
        },

        /**
         * Metro İstanbul sıkça sorulan sorular listesini döndürür.
         */
        getSikcaSorulanSorular(
            requestOptions?: RequestOptions<MetroApiResponse<MetroSSS[]>>,
        ): Promise<MetroApiResponse<MetroSSS[]>> {
            return client.get<MetroApiResponse<MetroSSS[]>>(
                `${METRO_V2}/FrequentlyAskedQuestions`,
                undefined,
                requestOptions,
            );
        },

        /**
         * Arızalı ekipman ve teknik birim özet istatistiklerini döndürür.
         */
        getArizaliEkipmanlar(
            requestOptions?: RequestOptions<MetroApiResponse<Record<string, unknown>[]>>,
        ): Promise<MetroApiResponse<Record<string, unknown>[]>> {
            return client.get<MetroApiResponse<Record<string, unknown>[]>>(
                `${METRO_V2}/GetFaultyEquipments`,
                undefined,
                requestOptions,
            );
        },

        /**
         * Belirli ekipman grubu (örn. "Asansör", "Yürüyen Merdiven") için arızalı ekipman detaylarını döndürür.
         */
        getArizaliEkipmanDetaylari(
            equipmentGroupName: string,
            requestOptions?: RequestOptions<MetroApiResponse<{ Equipments?: MetroArizaliEkipman[] }[]>>,
        ): Promise<MetroApiResponse<{ Equipments?: MetroArizaliEkipman[] }[]>> {
            return client.post<MetroApiResponse<{ Equipments?: MetroArizaliEkipman[] }[]>>(
                `${METRO_V2}/GetFaultyEquipmentDetails`,
                { EquipmentGroupName: equipmentGroupName },
                requestOptions,
            );
        },

        /**
         * Arıza tiplerini listeler.
         */
        getArizaTipleri(
            requestOptions?: RequestOptions<MetroApiResponse<MetroKodAd[]>>,
        ): Promise<MetroApiResponse<MetroKodAd[]>> {
            return client.get<MetroApiResponse<MetroKodAd[]>>(`${METRO_V2}/GetFailureTypes`, undefined, requestOptions);
        },

        /**
         * Teknik nesne türlerini (asansör, yürüyen merdiven vb.) listeler.
         */
        getTeknikNesneTurleri(
            requestOptions?: RequestOptions<MetroApiResponse<MetroKodAd[]>>,
        ): Promise<MetroApiResponse<MetroKodAd[]>> {
            return client.get<MetroApiResponse<MetroKodAd[]>>(
                `${METRO_V2}/GetTechnicalObjectTypes`,
                undefined,
                requestOptions,
            );
        },
    };
}
