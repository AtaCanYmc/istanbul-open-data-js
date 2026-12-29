# Uç Nokta Referansı

`IstanbulAPI` sınıfı üzerinden erişilebilen tüm servis ad alanları, metotlar ve upstream İBB uçları aşağıda listelenmiştir.

`IstanbulAPI` 6 ad alanında 52 metot sunar. `query` dışındaki tüm metotlar son argüman olarak [`RequestOptions`](CONFIGURATION.md#istek-seçenekleri) kabul eder.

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
| `getResource(id, requestOptions?)` | Belirli bir kaynağın (`resource_show`) meta verilerini döndürür. |
| `getOrganization(idOrName, requestOptions?)` | Belirli bir yayıncı kurumun (`organization_show`) detaylarını döndürür. |
| `getGroup(idOrName, requestOptions?)` | Belirli bir veri grubunun (`group_show`) detaylarını döndürür. |
| `getTag(idOrName, requestOptions?)` | Belirli bir etiketin (`tag_show`) detaylarını döndürür. |
| `getPortalStatus(requestOptions?)` | CKAN portalının sürüm ve sistem durum bilgilerini (`status_show`) döndürür. |

## `api.ispark` (`https://api.ibb.gov.tr/ispark/` ve `ispark-bike/`)

| Metot | Upstream Uç | Açıklama |
| :--- | :--- | :--- |
| `getParklar(requestOptions?)` | `GET ispark/Park` | Tüm İSPARK otoparklarını ve anlık boş kapasitelerini döndürür. |
| `getParkDetay(id, requestOptions?)` | `GET ispark/ParkDetay?id={id}` | Belirli bir otoparkın adres, tarife ve çalışma saati detaylarını döndürür. |
| `getIsbikeIstasyonlari(requestOptions?)` | `GET ispark-bike/GetAllStationStatus` | İSPARK İSBİKE bisiklet paylaşım istasyonlarının anlık durumlarını döndürür. |

## `api.metro` (`https://api.ibb.gov.tr/MetroIstanbul/`)

| Metot | Upstream Uç | Açıklama |
| :--- | :--- | :--- |
| `getHatlar(requestOptions?)` | `GET MetroIstanbul/api/MetroMobile/V2/GetLines` | Metro İstanbul hat listesini ve hat bilgilerini döndürür. |
| `getIstasyonlar(requestOptions?)` | `GET MetroIstanbul/api/MetroMobile/V2/GetStations` | Metro İstanbul istasyon listesini döndürür. |
| `getHatIstasyonlari(lineId, requestOptions?)` | `GET MetroIstanbul/api/MetroMobile/V2/GetStationById/{lineId}` | Belirli bir hatta ait istasyonları döndürür. |
| `getHatYonleri(lineId, requestOptions?)` | `GET MetroIstanbul/api/MetroMobile/V2/GetDirectionById/{lineId}` | Belirli bir hattın yön bilgilerini döndürür. |
| `getIstasyonYonleri(lineId, stationId, requestOptions?)` | `POST MetroIstanbul/api/MetroMobile/V2/GetDirectionsByLineIdAndStationId` | Belirli hat ve istasyon için geçerli yönleri döndürür. |
| `getSeferSaatleri(boardingStationId, directionId, dateTime?, requestOptions?)` | `POST MetroIstanbul/api/MetroMobile/V2/GetTimeTable` | Belirli istasyon ve yön için sefer saatlerini döndürür. |
| `getHizmetDurumlari(requestOptions?)` | `GET MetroIstanbul/api/MetroMobile/V2/GetServiceStatuses` | Hatların güncel hizmet durumlarını döndürür. |
| `getDuyurular(language?, requestOptions?)` | `GET MetroIstanbul/api/MetroMobile/V2/GetAnnouncements/{language}` | Dil bazlı duyuruları döndürür (`TR`, `EN`, `AR`). |
| `getHaberler(language?, requestOptions?)` | `GET MetroIstanbul/api/MetroMobile/V2/GetNews/{language}` | Dil bazlı haberleri döndürür. |
| `getBiletFiyatlari(language?, requestOptions?)` | `GET MetroIstanbul/api/MetroMobile/V2/GetTicketPrice/{language}` | Güncel bilet fiyat listesini döndürür. |
| `getProjeler(requestOptions?)` | `GET MetroIstanbul/api/MetroMobile/V2/GetLineProjects` | Devam eden raylı sistem projelerini listeler. |
| `getRayliSistemGruplari(requestOptions?)` | `GET MetroIstanbul/api/MetroMobile/V2/GetRailwayGroups` | Raylı sistem gruplarını (Metro, Tramvay, Füniküler, Teleferik) döndürür. |
| `getHaritalar(requestOptions?)` | `GET MetroIstanbul/api/MetroMobile/V2/GetMaps` | Ağ haritası listesini döndürür. |
| `getAdresler(language?, requestOptions?)` | `GET MetroIstanbul/api/MetroMobile/V2/GetAddresses/{language}` | İletişim ve adres bilgilerini döndürür. |
| `getEtkinlikler(requestOptions?)` | `GET MetroIstanbul/api/MetroMobile/V2/GetActivities` | Etkinlik listesini döndürür. |
| `getSikcaSorulanSorular(requestOptions?)` | `GET MetroIstanbul/api/MetroMobile/V2/FrequentlyAskedQuestions` | Sıkça sorulan soruları döndürür. |
| `getArizaliEkipmanlar(requestOptions?)` | `GET MetroIstanbul/api/MetroMobile/V2/GetFaultyEquipments` | Arızalı ekipman ve teknik birim özetlerini döndürür. |
| `getArizaliEkipmanDetaylari(equipmentGroupName, requestOptions?)` | `POST MetroIstanbul/api/MetroMobile/V2/GetFaultyEquipmentDetails` | Ekipman grubuna göre arızalı ekipman detaylarını döndürür. |
| `getArizaTipleri(requestOptions?)` | `GET MetroIstanbul/api/MetroMobile/V2/GetFailureTypes` | Arıza tiplerini listeler. |
| `getTeknikNesneTurleri(requestOptions?)` | `GET MetroIstanbul/api/MetroMobile/V2/GetTechnicalObjectTypes` | Teknik nesne türlerini (asansör, yürüyen merdiven vb.) listeler. |

## `api.iett` (`https://api.ibb.gov.tr/iett/`, SOAP 1.1)

| Metot | ASMX Servisi / SOAP Metodu | Açıklama |
| :--- | :--- | :--- |
| `getDuraklar(durakKodu?, requestOptions?)` | `UlasimAnaVeri/HatDurakGuzergah.asmx` / `GetDurak_json` | Durak listesini veya tek bir durak kodunun bilgisini döndürür. |
| `getHatlar(hatKodu?, requestOptions?)` | `UlasimAnaVeri/HatDurakGuzergah.asmx` / `GetHat_json` | Hat listesini veya tek bir hattın bilgisini döndürür. |
| `getGarajlar(requestOptions?)` | `UlasimAnaVeri/HatDurakGuzergah.asmx` / `GetGaraj_json` | İETT garaj listesini ve WKT koordinatlarını döndürür. |
| `getFiloAracKonumlari(requestOptions?)` | `FiloDurum/SeferGerceklesme.asmx` / `GetFiloAracKonum_json` | Tüm İETT filosundaki otobüslerin anlık konumlarını döndürür. |
| `getHatOtobusKonumlari(hatKodu, requestOptions?)` | `FiloDurum/SeferGerceklesme.asmx` / `GetHatOtoKonum_json` | Belirli bir hattaki otobüslerin anlık konumlarını döndürür. |
| `getBozukSatihlar(requestOptions?)` | `FiloDurum/SeferGerceklesme.asmx` / `GetBozukSatih_json` | Bildirilen bozuk yol satıh konumlarını döndürür. |
| `getKazaLokasyonlari(tarih, requestOptions?)` | `FiloDurum/SeferGerceklesme.asmx` / `GetKazaLokasyon_json` | Belirli tarihteki İETT kaza lokasyonlarını döndürür. |
| `getPlanlananSeferSaatleri(hatKodu, requestOptions?)` | `UlasimAnaVeri/PlanlananSeferSaati.asmx` / `GetPlanlananSeferSaati_json` | Belirli bir hattın planlanan sefer saatlerini döndürür. |
| `getDuyurular(requestOptions?)` | `UlasimDinamikVeri/Duyurular.asmx` / `GetDuyurular_json` | Güncel İETT hat ve sefer duyurularını döndürür. |
| `getAkaryakitTuketimi(yil, ay, requestOptions?)` | `AracAnaVeri/AracOzellik.asmx` / `GetAkarYakitToplamLitre_json` | Belirli yıl ve ay için toplam akaryakıt tüketim verisini (litre) döndürür. |

## `api.havaKalitesi` (`https://api.ibb.gov.tr/havakalitesi/`)

| Metot | Upstream Uç | Açıklama |
| :--- | :--- | :--- |
| `getIstasyonlar(requestOptions?)` | `GET havakalitesi/OpenDataPortalHandler/GetAQIStations` | İstanbul genelindeki hava kalitesi ölçüm istasyonlarını listeler. |
| `getIstasyonVerisi(stationId, startDate, endDate, requestOptions?)` | `GET havakalitesi/OpenDataPortalHandler/GetAQIByStationId` | Belirli bir istasyonun tarih aralığındaki AQI ve kirletici ölçümlerini döndürür. |

## `api.trafik` (`https://api.ibb.gov.tr/tkmservices/` ve `web/api/`)

| Metot | Upstream Uç | Açıklama |
| :--- | :--- | :--- |
| `getTrafikIndeksi(requestOptions?)` | `GET tkmservices/api/TrafficData/v1/TrafficIndex_Sc1_Cont` | Anlık İstanbul (`TI`), Anadolu (`TI_An`) ve Avrupa (`TI_Av`) trafik yoğunluk indeksini döndürür. |
| `getTrafikIndeksiGecmisi(day?, period?, requestOptions?)` | `GET tkmservices/api/TrafficData/v1/TrafficIndexHistory/{day}/{period}` | Geçmiş trafik yoğunluk indeksi serisini döndürür (varsayılan: `1`, `"5M"`). |
| `getSinyalizeKavsaklar(requestOptions?)` | `GET web/api/junction` | İstanbul genelindeki sinyalize kavşakların ad ve koordinat bilgilerini döndürür. |

## Yardımcı Dışa Aktarımlar

- **Önbellek ve Yeniden Deneme:** `MemoryCache`, `executeWithRetry`, `parseRetryAfter`, `DEFAULT_RETRY_CONFIG`
- **Hata Sınıfları:** `IstanbulError`, `ApiError`, `TimeoutError`, `NetworkError`, `AbortError`, `ValidationError`, `isAbortError`
- **Gözlemlenebilirlik ve Test:** `checkApiHealth`, `checkEndpointHealth`, `detectSchemaDrift`, `DEFAULT_HEALTH_PROBES`, `createMockClient`
- **Sayfalama ve Akış:** `paginatePackages`, `paginateDatastore`, `collectPages`, `streamCSVRows`, `streamDatastoreNDJSON`
- **Doğrulama ve Veri Dönüşümü:** `createObjectValidator`, `createArrayValidator`, `toGeoJSON`, `toGeoJSONFeature`, `extractCoordinates`, `parseCsvRecords`
