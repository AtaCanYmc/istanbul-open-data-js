# Endpoint Referansı

`IstanbulAPI` sınıfı üzerinden erişilebilen tüm servis ad alanları, metotlar ve upstream İBB uçları aşağıda listelenmiştir.

Tüm endpoint metotları isteğe bağlı son argüman olarak `RequestOptions` (`timeoutMs`, `signal`, `validate`, `cache`) kabul eder.

## `api.ckan` (`https://data.ibb.gov.tr/api/3/action/`)

| Metot | Açıklama |
| :--- | :--- |
| `searchPackages(query?, options?, requestOptions?)` | İBB CKAN veri seti kataloğunda metin, `fq`, sıralama ve sayfalama ile arama yapar. |
| `getPackage(idOrName, requestOptions?)` | Belirli bir veri setinin meta verilerini ve kaynak listesini döndürür. |
| `listPackages(options?, requestOptions?)` | Portaldaki tüm veri seti slug isimlerini listeler. |
| `query(resourceId)` | Akıcı (fluent) `CKANQueryBuilder` örneği döndürür. |
| `searchDatastore(resourceId, options?, requestOptions?)` | Aktif bir Datastore kaynağını sorgular (`q`, `filters`, `fields`, `sort`, `limit`, `offset`). |
| `dumpDatastore(resourceId, requestOptions?)` | Bir Datastore kaynağının tüm kayıtlarını JSON olarak indirir. |
| `listOrganizations(requestOptions?)` | Yayıncı daire başkanlıkları ve iştiraklerin listesini döndürür. |
| `listGroups(requestOptions?)` | Portal veri gruplarını listeler. |
| `listTags(options?, requestOptions?)` | Portal etiketlerini listeler. |

## `api.ispark` (`https://api.ibb.gov.tr/ispark/`)

| Metot | Upstream Uç | Açıklama |
| :--- | :--- | :--- |
| `getParklar(requestOptions?)` | `GET ispark/Park` | Tüm İSPARK otoparklarını ve anlık boş kapasitelerini döndürür. |
| `getParkDetay(id, requestOptions?)` | `GET ispark/ParkDetay?id={id}` | Belirli bir otoparkın adres, tarife ve çalışma saati detaylarını döndürür. |

## `api.metro` (`https://api.ibb.gov.tr/MetroIstanbul/`)

| Metot | Upstream Uç | Açıklama |
| :--- | :--- | :--- |
| `getHatlar(requestOptions?)` | `GET MetroIstanbul/api/MetroMobile/V2/GetLines` | Metro İstanbul hat listesini ve hat bilgilerini döndürür. |
| `getIstasyonlar(requestOptions?)` | `GET MetroIstanbul/api/MetroMobile/V2/GetStations` | Metro İstanbul istasyon listesini döndürür. |

## `api.iett` (`https://api.ibb.gov.tr/iett/` — SOAP 1.1)

| Metot | ASMX Servisi / SOAP Metodu | Açıklama |
| :--- | :--- | :--- |
| `getDuraklar(durakKodu?, requestOptions?)` | `UlasimAnaVeri/HatDurakGuzergah.asmx` / `GetDurak_json` | Durak listesini veya tek bir durak kodunun bilgisini döndürür. |
| `getHatlar(hatKodu?, requestOptions?)` | `UlasimAnaVeri/HatDurakGuzergah.asmx` / `GetHat_json` | Hat listesini veya tek bir hattın bilgisini döndürür. |
| `getFiloAracKonumlari(requestOptions?)` | `FiloDurum/SeferGerceklesme.asmx` / `GetFiloAracKonum_json` | Tüm İETT filosundaki otobüslerin anlık konumlarını döndürür. |
| `getHatOtobusKonumlari(hatKodu, requestOptions?)` | `FiloDurum/SeferGerceklesme.asmx` / `GetHatOtoKonum_json` | Belirli bir hattaki otobüslerin anlık konumlarını döndürür. |
| `getPlanlananSeferSaatleri(hatKodu, requestOptions?)` | `UlasimAnaVeri/PlanlananSeferSaati.asmx` / `GetPlanlananSeferSaati_json` | Belirli bir hattın planlanan sefer saatlerini döndürür. |
| `getDuyurular(requestOptions?)` | `UlasimDinamikVeri/Duyurular.asmx` / `GetDuyurular_json` | Güncel İETT hat ve sefer duyurularını döndürür. |

## `api.havaKalitesi` (`https://api.ibb.gov.tr/havakalitesi/`)

| Metot | Upstream Uç | Açıklama |
| :--- | :--- | :--- |
| `getIstasyonlar(requestOptions?)` | `GET havakalitesi/OpenDataPortalHandler/GetAQIStations` | İstanbul genelindeki hava kalitesi ölçüm istasyonlarını listeler. |
| `getIstasyonVerisi(stationId, startDate, endDate, requestOptions?)` | `GET havakalitesi/OpenDataPortalHandler/GetAQIByStationId` | Belirli bir istasyonun tarih aralığındaki AQI ve kirletici ölçümlerini döndürür. |

## `api.trafik` (`https://api.ibb.gov.tr/tkmservices/`)

| Metot | Upstream Uç | Açıklama |
| :--- | :--- | :--- |
| `getTrafikIndeksi(requestOptions?)` | `GET tkmservices/api/TrafficData/v1/TrafficIndex_Sc1_Cont` | Anlık İstanbul (`TI`), Anadolu (`TI_An`) ve Avrupa (`TI_Av`) trafik yoğunluk indeksini döndürür. |

## Yardımcı Dışa Aktarımlar

- **Önbellek ve Yeniden Deneme:** `MemoryCache`, `executeWithRetry`, `parseRetryAfter`, `DEFAULT_RETRY_CONFIG`
- **Hata Sınıfları:** `IstanbulError`, `ApiError`, `TimeoutError`, `NetworkError`, `AbortError`, `ValidationError`, `isAbortError`
- **Gözlemlenebilirlik ve Test:** `checkApiHealth`, `checkEndpointHealth`, `detectSchemaDrift`, `DEFAULT_HEALTH_PROBES`, `createMockClient`
- **Sayfalama ve Akış:** `paginatePackages`, `paginateDatastore`, `collectPages`, `streamCSVRows`, `streamDatastoreNDJSON`
- **Doğrulama ve Veri Dönüşümü:** `createObjectValidator`, `createArrayValidator`, `toGeoJSON`, `toGeoJSONFeature`, `extractCoordinates`, `parseCsvRecords`
