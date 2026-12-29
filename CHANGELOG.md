# Changelog

Bu proje [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) biçimini ve [Semantic Versioning](https://semver.org/) sürümlemesini izler.

## [0.4.0](https://github.com/AtaCanYmc/istanbul-open-data-js/compare/v0.3.0...v0.4.0) (2026-12-29)


### Features

* **docs:** integrate Material for MkDocs into site/docs and Pages workflow ([#5](https://github.com/AtaCanYmc/istanbul-open-data-js/issues/5)) ([e5a5f35](https://github.com/AtaCanYmc/istanbul-open-data-js/commit/e5a5f35013874715881beec72530d46ea1de7ad3))


### Bug Fixes

* run npm-installed commands and rebuild docs, README, and site ([#7](https://github.com/AtaCanYmc/istanbul-open-data-js/issues/7)) ([bc48552](https://github.com/AtaCanYmc/istanbul-open-data-js/commit/bc4855290d0b71af2f25e7f3965d42e12fc8083c))

## [0.3.0](https://github.com/AtaCanYmc/istanbul-open-data-js/compare/v0.2.0...v0.3.0) (2026-12-29)


### Features

* expand IBB endpoints, fix edge-case bugs, and raise coverage to 97% ([#2](https://github.com/AtaCanYmc/istanbul-open-data-js/issues/2)) ([61feae1](https://github.com/AtaCanYmc/istanbul-open-data-js/commit/61feae126011c7637d7d84e8dd359e5e84d45d67))

## [0.2.0](https://github.com/AtaCanYmc/istanbul-open-data-js/compare/v0.1.0...v0.2.0) (2026-12-29)


### Features

* initialize istanbul-open-data-js library, cli, mcp, tests, and docs ([c32ca3f](https://github.com/AtaCanYmc/istanbul-open-data-js/commit/c32ca3fff187ef066d07238d95744dce5fc42bd4))


### Bug Fixes

* **pkg:** normalize bin paths for npm publish ([d82739e](https://github.com/AtaCanYmc/istanbul-open-data-js/commit/d82739e56ec1fff041859e9857a1f67616df7a0e))
* **site:** prevent horizontal overflow in hero grid and narrow viewports ([0f8ed50](https://github.com/AtaCanYmc/istanbul-open-data-js/commit/0f8ed502bcc93d03e83554b24f4a76e8896fb851))

## [0.1.0] - 2026-12-29

### Eklenenler

- `IstanbulAPI` ve `IstanbulClient` (REST, SOAP 1.1, CKAN v3, CKAN Dump, CSV desteği).
- İBB servis modülleri: `ckan` (+ `CKANQueryBuilder`), `ispark`, `metro`, `iett`, `havaKalitesi`, `trafik`.
- Kararlılık özellikleri: `MemoryCache`, `Retry-After` destekli üstel geri çekilme, `AbortSignal`, zaman aşımı, çalışma zamanı doğrulayıcılar, yapılandırılmış `IstanbulLogger` ve yaşam döngüsü interceptor'ları.
- Gözlemlenebilirlik ve akış yardımcıları: `checkApiHealth`, `detectSchemaDrift`, `createMockClient`, `paginatePackages`, `paginateDatastore`, `streamCSVRows`, `streamDatastoreNDJSON`, `toGeoJSON` (WKT `POINT` desteği dahil).
- `istanbul-cli` (`search`, `inspect`, `datastore`, `stats`, `ispark`, `trafik`, `health`, `completion`) ve `istanbul-mcp` stdio sunucusu.
- Çevrimdışı birim/güvenlik/CLI/MCP test paketi, canlı İBB API entegrasyon testleri, `Makefile` ve GitHub Actions CI iş akışları.
