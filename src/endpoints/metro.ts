import { IstanbulClient, RequestOptions } from "../client.js";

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

export function metro(client: IstanbulClient) {
    return {
        /**
         * Metro İstanbul hat listesini ve genel hat bilgilerini döndürür.
         */
        getHatlar(
            requestOptions?: RequestOptions<MetroApiResponse<MetroHat[]>>,
        ): Promise<MetroApiResponse<MetroHat[]>> {
            return client.get<MetroApiResponse<MetroHat[]>>(
                "MetroIstanbul/api/MetroMobile/V2/GetLines",
                undefined,
                requestOptions,
            );
        },

        /**
         * Metro İstanbul istasyon listesini döndürür.
         */
        getIstasyonlar(
            requestOptions?: RequestOptions<MetroApiResponse<MetroIstasyon[]>>,
        ): Promise<MetroApiResponse<MetroIstasyon[]>> {
            return client.get<MetroApiResponse<MetroIstasyon[]>>(
                "MetroIstanbul/api/MetroMobile/V2/GetStations",
                undefined,
                requestOptions,
            );
        },
    };
}
