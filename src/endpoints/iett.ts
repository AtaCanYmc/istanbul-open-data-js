import { IstanbulClient, RequestOptions } from "../client.js";

export interface IettDurak {
    SDURAKKODU: number | string;
    SDURAKADI: string;
    KOORDINAT?: string;
    ILCEADI?: string;
    SYON?: string;
    AKILLI?: string;
    FIZIKI?: string;
    DURAK_TIPI?: string;
    [key: string]: unknown;
}

export interface IettHat {
    SHATKODU: string;
    SHATADI: string;
    TARIFE?: string;
    HAT_DURUMU?: string;
    BOLGE?: string;
    SEFER_SURESI?: number;
    [key: string]: unknown;
}

export interface IettGaraj {
    ID: number;
    GARAJ_ADI: string;
    GARAJ_KODU: string;
    KOORDINAT?: string;
    [key: string]: unknown;
}

export interface IettAracKonum {
    kapino: string;
    boylam: string;
    enlem: string;
    hiz?: string;
    plaka?: string;
    hatkodu?: string;
    guzergahkodu?: string;
    son_konum_zamani?: string;
    [key: string]: unknown;
}

export interface IettBozukSatih {
    NMESAJID: number;
    SKAPINUMARASI?: string;
    SSOFORSICILNO?: string;
    SMESAJMETNI?: string;
    DTKAYITZAMANI?: string;
    NBOYLAM?: number;
    NENLEM?: number;
    [key: string]: unknown;
}

export interface IettKazaLokasyon {
    KAZASAAT?: string;
    BOYLAM?: number;
    ENLEM?: number;
    [key: string]: unknown;
}

export interface IettSeferSaati {
    SHATKODU: string;
    HATADI?: string;
    SGUZERAH?: string;
    SYON?: string;
    SGUNTIPI?: string;
    GUZERGAH_ISARETI?: string;
    SSERVISTIPI?: string;
    DT?: string;
    [key: string]: unknown;
}

export interface IettDuyuru {
    HATKODU?: string;
    HAT?: string;
    TIP?: string;
    GUNCELLEME_SAATI?: string;
    MESAJ?: string;
    [key: string]: unknown;
}

export interface IettAkaryakitTuketimi {
    Yil?: number;
    Ay?: number;
    ToplamLitre?: number;
    [key: string]: unknown;
}

const HAT_DURAK_SERVICE = "iett/UlasimAnaVeri/HatDurakGuzergah.asmx";
const SEFER_SAATI_SERVICE = "iett/UlasimAnaVeri/PlanlananSeferSaati.asmx";
const FILO_DURUM_SERVICE = "iett/FiloDurum/SeferGerceklesme.asmx";
const DUYURU_SERVICE = "iett/UlasimDinamikVeri/Duyurular.asmx";
const ARAC_OZELLIK_SERVICE = "iett/AracAnaVeri/AracOzellik.asmx";

export function iett(client: IstanbulClient) {
    return {
        /**
         * İETT durak listesini veya belirli bir durak koduna ait bilgileri döndürür.
         */
        getDuraklar(durakKodu = "", requestOptions?: RequestOptions<IettDurak[]>): Promise<IettDurak[]> {
            return client.postSOAP<IettDurak[]>(
                HAT_DURAK_SERVICE,
                "GetDurak_json",
                { DurakKodu: durakKodu },
                requestOptions,
            );
        },

        /**
         * İETT hat listesini veya belirli bir hat koduna ait bilgileri döndürür.
         */
        getHatlar(hatKodu = "", requestOptions?: RequestOptions<IettHat[]>): Promise<IettHat[]> {
            return client.postSOAP<IettHat[]>(HAT_DURAK_SERVICE, "GetHat_json", { HatKodu: hatKodu }, requestOptions);
        },

        /**
         * İETT garaj listesini ve WKT koordinatlarını döndürür.
         */
        getGarajlar(requestOptions?: RequestOptions<IettGaraj[]>): Promise<IettGaraj[]> {
            return client.postSOAP<IettGaraj[]>(HAT_DURAK_SERVICE, "GetGaraj_json", {}, requestOptions);
        },

        /**
         * Tüm İETT filosundaki otobüslerin anlık konumlarını döndürür.
         */
        getFiloAracKonumlari(requestOptions?: RequestOptions<IettAracKonum[]>): Promise<IettAracKonum[]> {
            return client.postSOAP<IettAracKonum[]>(FILO_DURUM_SERVICE, "GetFiloAracKonum_json", {}, requestOptions);
        },

        /**
         * Belirli bir hat kodunda çalışan otobüslerin anlık konumlarını döndürür.
         */
        getHatOtobusKonumlari(
            hatKodu: string,
            requestOptions?: RequestOptions<IettAracKonum[]>,
        ): Promise<IettAracKonum[]> {
            return client.postSOAP<IettAracKonum[]>(
                FILO_DURUM_SERVICE,
                "GetHatOtoKonum_json",
                { HatKodu: hatKodu },
                requestOptions,
            );
        },

        /**
         * İETT şoförleri tarafından bildirilen bozuk yol satıh konumlarını döndürür.
         */
        getBozukSatihlar(requestOptions?: RequestOptions<IettBozukSatih[]>): Promise<IettBozukSatih[]> {
            return client.postSOAP<IettBozukSatih[]>(FILO_DURUM_SERVICE, "GetBozukSatih_json", {}, requestOptions);
        },

        /**
         * Belirli bir tarihteki (örn. "2026-12-28") İETT kaza lokasyonlarını döndürür.
         */
        getKazaLokasyonlari(
            tarih: string,
            requestOptions?: RequestOptions<IettKazaLokasyon[]>,
        ): Promise<IettKazaLokasyon[]> {
            return client.postSOAP<IettKazaLokasyon[]>(
                FILO_DURUM_SERVICE,
                "GetKazaLokasyon_json",
                { Tarih: tarih },
                requestOptions,
            );
        },

        /**
         * Belirli bir hat koduna ait planlanan sefer saatlerini döndürür.
         */
        getPlanlananSeferSaatleri(
            hatKodu: string,
            requestOptions?: RequestOptions<IettSeferSaati[]>,
        ): Promise<IettSeferSaati[]> {
            return client.postSOAP<IettSeferSaati[]>(
                SEFER_SAATI_SERVICE,
                "GetPlanlananSeferSaati_json",
                { HatKodu: hatKodu },
                requestOptions,
            );
        },

        /**
         * Güncel İETT hat ve sefer duyurularını döndürür.
         */
        getDuyurular(requestOptions?: RequestOptions<IettDuyuru[]>): Promise<IettDuyuru[]> {
            return client.postSOAP<IettDuyuru[]>(DUYURU_SERVICE, "GetDuyurular_json", {}, requestOptions);
        },

        /**
         * Belirli yıl ve ay için İETT toplam akaryakıt tüketim verilerini (litre) döndürür.
         */
        getAkaryakitTuketimi(
            yil: number,
            ay: number,
            requestOptions?: RequestOptions<IettAkaryakitTuketimi[]>,
        ): Promise<IettAkaryakitTuketimi[]> {
            return client.postSOAP<IettAkaryakitTuketimi[]>(
                ARAC_OZELLIK_SERVICE,
                "GetAkarYakitToplamLitre_json",
                { Yil: yil, Ay: ay },
                requestOptions,
            );
        },
    };
}
