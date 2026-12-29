# Yol Haritası

Bu belge `istanbul-open-data-js` projesinin tamamlanan kilometre taşlarını, aktif geliştirme başlıklarını ve planlanan sürüm hedeflerini tanımlar. Yayımlanan sürümlerin ayrıntılı listesi için [CHANGELOG.md](CHANGELOG.md), mevcut tüm servis metotları için [docs/ENDPOINTS.md](docs/ENDPOINTS.md) dosyasına bakın.

## Sürüm Özeti

| Sürüm | Odak | Durum |
| :--- | :--- | :--- |
| **v0.1.0** | Çekirdek `IstanbulClient`, 6 servis ad alanı, `istanbul-cli`, `istanbul-mcp` | Tamamlandı |
| **v0.2.0** | GitHub Pages dokümantasyon sitesi (`site/`), `llms.txt`, Release Please otomasyonu | Tamamlandı |
| **v0.3.0** | 30 yeni canlı İBB ucu, `client.post`, güvenilirlik düzeltmeleri ve %97+ test kapsamı | Devam Ediyor |
| **v0.4.0** | CLI alan alt komutları (`metro`, `iett`, `hava-kalitesi`) ve CKAN alan yardımcıları | Planlanan |
| **v1.0.0** | Kararlı API sözleşmesi, coğrafi sorgu yardımcıları ve üretim gözlemlenebilirliği | Hedef |

---

## v0.1.0 (Tamamlandı)

- `IstanbulClient` çekirdeği: REST JSON (`get`), bağımlılıksız SOAP 1.1 (`postSOAP`), CKAN v3 (`getCKAN`), CKAN Dump (`getCKANDump`) ve CSV (`getCSV`).
- Kararlılık katmanı: `MemoryCache`, `Retry-After` destekli üstel yeniden deneme, `AbortSignal`, zaman aşımı (`TimeoutError`), çalışma zamanı şema doğrulama, logger ve interceptor kancaları.
- İlk 6 servis ad alanı: `ckan`, `ispark`, `metro`, `iett`, `havaKalitesi`, `trafik`.
- Gözlemlenebilirlik ve yardımcı araçlar: `checkApiHealth`, `detectSchemaDrift`, `createMockClient`, `paginatePackages`, `paginateDatastore`, `streamCSVRows`, `streamDatastoreNDJSON`, `toGeoJSON`.
- `istanbul-cli` (`search`, `inspect`, `datastore`, `stats`, `ispark`, `trafik`, `health`, `completion`) ve `istanbul-mcp` (6 MCP aracı).
- GitHub Actions CI ve zamanlanmış canlı API sağlık iş akışları.

## v0.2.0 (Tamamlandı)

- `docs/` içeriğinden otomatik üretilen statik dokümantasyon sitesi (`scripts/build-site.js` → `site/`) ve GitHub Pages yayını.
- Ajan ve LLM entegrasyonları için `site/llms.txt` ve yapılandırılmış referans sayfaları.
- Release Please sürüm otomasyonu ve paket yayın altyapısı.

## v0.3.0 (Devam Ediyor)

- [x] `IstanbulClient.post()` JSON POST desteği (önbellek, yeniden deneme, zaman aşımı, iptal ve path-traversal korumasıyla).
- [x] Canlı İBB taraması ile doğrulanan **30 yeni uç nokta**:
  - `api.metro` (+18): hat bazlı istasyonlar, yönler, sefer saatleri (`GetTimeTable`), hizmet durumları, duyurular, haberler, bilet fiyatları, projeler, raylı sistem grupları, haritalar, adresler, etkinlikler, SSS, arızalı ekipman özet ve detayları, arıza tipleri ve teknik nesne türleri.
  - `api.iett` (+4): garajlar (`GetGaraj_json`), bozuk satıh bildirimleri (`GetBozukSatih_json`), kaza lokasyonları (`GetKazaLokasyon_json`) ve aylık akaryakıt tüketimi (`GetAkarYakitToplamLitre_json`).
  - `api.trafik` (+2): geçmiş trafik yoğunluk indeksi (`TrafficIndexHistory`) ve sinyalize kavşak konumları (`web/api/junction`).
  - `api.ispark` (+1): İSBİKE bisiklet istasyon durumları (`GetAllStationStatus`).
  - `api.ckan` (+5): `getResource`, `getOrganization`, `getGroup`, `getTag`, `getPortalStatus`.
- [x] Genişletilmiş GeoJSON koordinat çıkarımı (`XCoord`/`YCoord`, `NBOYLAM`/`NENLEM`, `KOORDINAT` WKT ve `null` alanlarda diğer koordinat kaynağına düşme).
- [x] Güvenlik ve güvenilirlik düzeltmeleri: URL-encoded path traversal koruması, `getCSV`/`postSOAP`/`getCKAN` deterministik önbellek anahtarları, kendi kendini kapatan SOAP `Result` etiketi desteği, `isRetryableError` kelime sınırı eşleşmesi, `maxRows: 0` / `maxItems: 0` sınır korumaları.
- [x] Kapsamlı birim test paketi (91 birim testi, %97+ satır kapsamı, tüm endpoint modüllerinde %100 kapsam) ve genişletilmiş canlı API entegrasyon testleri.
- [ ] Tekil İSBİKE istasyon sorgusu (`ispark-bike/GetStationStatus?guid=...`).

## v0.4.0 (Planlanan)

- **`istanbul-cli` yeni alt komutları:**
  - `metro`: hat listesi, hat hizmet durumları, bilet fiyatları ve istasyon sefer saatleri.
  - `iett`: hat bazlı canlı otobüs konumları, durak arama ve güncel duyurular.
  - `hava-kalitesi`: istasyon listesi ve son ölçüm/AQI özeti.
- **CKAN tabanlı tipli alan yardımcıları:**
  - `iski`: CKAN üzerindeki baraj doluluk ve su tüketim kaynaklarına tip güvenli erişim.
  - `sehirHatlari`: iskele ve vapur sefer istatistikleri için hazır sorgu yardımcıları.
  - `ibbWifi`: İBB WiFi lokasyon veri seti için GeoJSON destekli yardımcı.
- **Coğrafi ve yakınlık filtreleme yardımcıları:**
  - Haversine mesafe hesaplama ve yarıçap bazlı filtreleme (`filterByRadius(items, { lat, lng, radiusKm })`) ile en yakın otopark, durak veya istasyonu tek çağrıda bulma.

## v1.0.0 (Hedef)

- **Kararlı SemVer API sözleşmesi:** Tüm dışa aktarılan tip, hata sınıfı ve endpoint imzalarının dondurulması.
- **Gelişmiş önbellek ve dağıtık çalışma:** Harici `CacheProvider` (Redis / dosya sistemi) referans örnekleri ve istek tekilleştirme (in-flight request deduplication).
- **Sözleşme (Contract) ve şema izleme:** Haftalık canlı API şema snapshot karşılaştırmaları ile upstream İBB değişikliklerinin erken tespiti.
- **Dağıtım ve ekosistem:** npm OIDC güvenilir yayını (Trusted Publishing), otomatik `dist/` paket doğrulaması ve etkileşimli web dokümantasyonunda tüm yeni uçların örneklenmesi.

---

## Kapsam Dışı ve Upstream Kısıtları

İBB Açık Veri Portalı kataloğunda listelenmesine rağmen canlı taramada erişilemeyen veya özel yetkilendirme/gateway politikası gerektiren servisler (`teas/api/open_data`, `ispark/parket-devamet/*`, `halfiyatlaripublicdata.ibb.gov.tr`, `iett/ibb/ibb360.asmx`, `istac-zwr-toplam-yil-ws` SAP RFC) bilinçli olarak SDK kapsamı dışında tutulur. Bu servisler İBB tarafından yeniden halka açık ve kararlı biçimde sunulduğunda doğrulanarak eklenir.

## Önceliklendirme ve Katkı

Yol haritasındaki maddeler gerçek İBB servis kararlılığı, topluluk geri bildirimleri ve bakım maliyetine göre önceliklendirilir. Yeni veri kaynağı önerisi veya katkı süreci için [CONTRIBUTING.md](CONTRIBUTING.md) dosyasına bakın.
