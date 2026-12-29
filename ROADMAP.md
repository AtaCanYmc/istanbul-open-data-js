# Yol Haritası

## v0.1.0 (Tamamlandı)

- `IstanbulClient` çekirdeği (REST, bağımlılıksız SOAP 1.1, CKAN v3, CKAN Dump, CSV).
- Kararlılık katmanı: `MemoryCache`, `Retry-After` destekli yeniden deneme, `AbortSignal`, zaman aşımı, çalışma zamanı şema doğrulama, logger ve interceptor kancaları.
- İlk İBB servis modülleri: `ckan`, `ispark`, `metro`, `iett`, `havaKalitesi`, `trafik`.
- Gözlemlenebilirlik ve yardımcı araçlar: `checkApiHealth`, `detectSchemaDrift`, `createMockClient`, `paginatePackages`, `paginateDatastore`, `streamCSVRows`, `streamDatastoreNDJSON`, `toGeoJSON`.
- `istanbul-cli` (`search`, `inspect`, `datastore`, `stats`, `ispark`, `trafik`, `health`, `completion`) ve `istanbul-mcp`.
- GitHub Actions CI ve zamanlanmış canlı API sağlık iş akışları.

## v0.2.0 (Planlanan)

- CKAN tabanlı hazır yardımcı modüller: `iski` (baraj/duyuru veri setleri), `sehirHatları` (iskele ve sefer istatistikleri), `wifi` (İBB WiFi lokasyonları).
- İETT güzergah ve durak-bazlı yaklaşan otobüs yardımcıları.
- Metro İstanbul sefer saatleri ve istasyon detay uçları.

## v0.3.0 (Planlanan)

- `istanbul-cli` için `iett`, `metro` ve `hava-kalitesi` alt komutları.
- Statik dokümantasyon sitesi (`site/`) ve GitHub Pages yayını.
- Release Please otomasyonu ve npm OIDC güvenilir yayını.
