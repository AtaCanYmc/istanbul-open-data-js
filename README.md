# istanbul-open-data-js

[English README](README.en.md)

İstanbul Büyükşehir Belediyesi (İBB) Açık Veri Portalı (`data.ibb.gov.tr`) ve canlı belediye servisleri (`api.ibb.gov.tr`) için TypeScript/JavaScript kütüphanesi, CLI ve MCP sunucusu.

## Özellikler

- **İBB CKAN v3 Portalı (`api.ckan`):** 597+ veri seti üzerinde arama, paket inceleme, Datastore sorgulama ve akıcı `CKANQueryBuilder`.
- **İSPARK (`api.ispark`):** Otopark listesi, anlık boş kapasite ve otopark detayları.
- **Metro İstanbul (`api.metro`):** Raylı sistem hat ve istasyon bilgileri.
- **İETT (`api.iett`):** SOAP/ASMX servisleri üzerinden durak, hat, anlık filo konumu, planlanan sefer saatleri ve duyurular.
- **Hava Kalitesi (`api.havaKalitesi`):** Ölçüm istasyonları ve tarih aralığına göre AQI/kirletici verileri.
- **TKM Trafik (`api.trafik`):** İstanbul, Anadolu ve Avrupa yakası anlık trafik yoğunluk indeksi.
- **Kararlılık ve Gözlemlenebilirlik:** `MemoryCache`, `Retry-After` destekli üstel geri çekilme, `AbortSignal` ve zaman aşımı yönetimi, çalışma zamanı şema doğrulama, yapılandırılmış logger/interceptor kancaları, sağlık ve şema kayması kontrolü (`checkApiHealth`), sayfalama/akış yardımcıları (`paginateDatastore`, `streamCSVRows`) ve deterministik test mock istemcisi (`createMockClient`).
- **GeoJSON, CLI ve MCP:** RFC 7946 GeoJSON dönüşümü (`toGeoJSON`), `istanbul-cli` ve `istanbul-mcp`.

## Kurulum

Gereksinim: Node.js >= 22.12.0.

```bash
npm install
npm run build
```

## Hızlı Başlangıç

```ts
import { IstanbulAPI, checkApiHealth, toGeoJSON } from "istanbul-open-data-js";

const api = new IstanbulAPI({
    cache: true,
    retry: true,
    timeoutMs: 10_000,
});

// Anlık trafik yoğunluk indeksi
const trafik = await api.trafik.getTrafikIndeksi();

// İSPARK otoparkları ve GeoJSON dönüşümü
const parklar = await api.ispark.getParklar();
const geojson = toGeoJSON(parklar);

// İBB Açık Veri Portalı (CKAN) araması
const katalog = await api.ckan.searchPackages("iski", { rows: 5 });

// İETT duyuruları (SOAP)
const duyurular = await api.iett.getDuyurular();

// Upstream servis sağlığı ve şema kayması kontrolü
const health = await checkApiHealth(api);
```

## Dokümantasyon

- [Endpoint Referansı](docs/ENDPOINTS.md)
- [CLI Rehberi](docs/CLI.md)
- [MCP Sunucusu Rehberi](docs/MCP.md)
- [Kod Örnekleri](docs/EXAMPLES.md)
- [Test Rehberi](tests/README.md)
- [Katkı Rehberi](CONTRIBUTING.md)
- [Güvenlik Politikası](SECURITY.md)
- [Yol Haritası](ROADMAP.md)
- [Değişiklik Günlüğü](CHANGELOG.md)

## Geliştirme Komutları

```bash
make check             # build + typecheck + lint + test
npm run test:coverage  # Kapsam raporu ile çevrimdışı birim testleri
npm run test:live      # Canlı İBB API entegrasyon testleri (LIVE_API_TESTS=1)
```

## Lisans

[Apache-2.0](LICENSE)
