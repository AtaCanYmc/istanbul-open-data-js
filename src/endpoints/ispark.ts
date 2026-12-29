import { IstanbulClient, RequestOptions } from "../client.js";

export interface IsparkOtopark {
    parkID: number;
    parkName: string;
    lat: string;
    lng: string;
    capacity: number;
    emptyCapacity: number;
    workHours: string;
    parkType: string;
    freeTime: number;
    district: string;
    isOpen: number;
}

export interface IsparkOtoparkDetay extends IsparkOtopark {
    locationName?: string;
    address?: string;
    areaPolygon?: string;
    tariff?: string;
    updateDate?: string;
    monthlyFee?: number;
}

export function ispark(client: IstanbulClient) {
    return {
        /**
         * Tüm İSPARK otoparklarını ve anlık boş kapasite bilgilerini döndürür.
         */
        getParklar(requestOptions?: RequestOptions<IsparkOtopark[]>): Promise<IsparkOtopark[]> {
            return client.get<IsparkOtopark[]>("ispark/Park", undefined, requestOptions);
        },

        /**
         * Belirli bir İSPARK otoparkının detaylı bilgilerini (tarife, adres, çalışma saati) döndürür.
         */
        getParkDetay(id: number, requestOptions?: RequestOptions<IsparkOtoparkDetay[]>): Promise<IsparkOtoparkDetay[]> {
            return client.get<IsparkOtoparkDetay[]>("ispark/ParkDetay", { id }, requestOptions);
        },
    };
}
