# Changelog

Bu proje [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) biçimini ve [Semantic Versioning](https://semver.org/) sürümlemesini izler.

## [0.1.0] - 2026-12-29

### Eklenenler

- `IstanbulAPI` ve `IstanbulClient` (REST, SOAP 1.1, CKAN v3, CKAN Dump, CSV desteği).
- İBB servis modülleri: `ckan` (+ `CKANQueryBuilder`), `ispark`, `metro`, `iett`, `havaKalitesi`, `trafik`.
- Kararlılık özellikleri: `MemoryCache`, `Retry-After` destekli üstel geri çekilme, `AbortSignal`, zaman aşımı, çalışma zamanı doğrulayıcılar, yapılandırılmış `IstanbulLogger` ve yaşam döngüsü interceptor'ları.
- Gözlemlenebilirlik ve akış yardımcıları: `checkApiHealth`, `detectSchemaDrift`, `createMockClient`, `paginatePackages`, `paginateDatastore`, `streamCSVRows`, `streamDatastoreNDJSON`, `toGeoJSON` (WKT `POINT` desteği dahil).
- `istanbul-cli` (`search`, `inspect`, `datastore`, `stats`, `ispark`, `trafik`, `health`, `completion`) ve `istanbul-mcp` stdio sunucusu.
- Çevrimdışı birim/güvenlik/CLI/MCP test paketi, canlı İBB API entegrasyon testleri, `Makefile` ve GitHub Actions CI iş akışları.
