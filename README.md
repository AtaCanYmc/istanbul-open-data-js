<p align="center">
  <img src="assets/logo.svg" alt="istanbul-open-data-js logo" width="160" height="160" />
</p>

# istanbul-open-data-js

İstanbul Büyükşehir Belediyesi (İBB) Açık Veri Portalı (`data.ibb.gov.tr`) ve canlı belediye servisleri (`api.ibb.gov.tr`) için geliştirilmiş TypeScript ve JavaScript istemci kütüphanesi, terminal CLI aracı ve Model Context Protocol (MCP) sunucusu.

[![CI](https://github.com/AtaCanYmc/istanbul-open-data-js/actions/workflows/ci.yml/badge.svg)](https://github.com/AtaCanYmc/istanbul-open-data-js/actions/workflows/ci.yml)
[![Pages Deployment](https://github.com/AtaCanYmc/istanbul-open-data-js/actions/workflows/pages.yml/badge.svg)](https://github.com/AtaCanYmc/istanbul-open-data-js/actions/workflows/pages.yml)
[![License](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](LICENSE)
[![Node Version](https://img.shields.io/badge/Node-%3E%3D22.12.0-339933.svg)](https://nodejs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6.svg)](https://www.typescriptlang.org/)

[Türkçe](README.md) | [English](README.en.md) | [Canlı Tanıtım ve Dokümantasyon](https://atacanymc.github.io/istanbul-open-data-js/)

---

## Bir Bakışta

| Bileşen | Giriş noktası | Kapsam |
| --- | --- | --- |
| Kütüphane | `import { IstanbulAPI } from "istanbul-open-data-js"` | 6 servis ad alanı (CKAN, İSPARK, Metro, İETT SOAP, Hava Kalitesi, TKM Trafik), `CKANQueryBuilder`, önbellek, retry, zaman aşımı, şema doğrulama, sağlık kontrolü, akış ve GeoJSON dönüştürücü. |
| CLI | `istanbul-cli` | `search`, `inspect`, `datastore`, `stats`, `ispark`, `trafik`, `health` ve `completion` komutları; tablo, JSON, CSV ve NDJSON çıktısı. |
| MCP sunucusu | `istanbul-mcp` | CKAN kataloğu, Datastore sorguları, özetleme ve dinamik servis metodu çağrıları için 6 MCP aracı. |

### Uyumluluk

| Ortam | Gereksinim ve davranış |
| --- | --- |
| Node.js | 22.12 veya üzeri. CI, 22.x ve 24.x sürümlerinde çalışır. `package.json` `engines.node` alanı `>=22.12.0` değerini belirtir. |
| Tarayıcı | ESM destekli paketleyici ile çalışır. CKAN istekleri tarayıcıda varsayılan olarak güvenli JSONP kullanır; `browserTransport: "fetch"` veya `"fetch-first"` ile değiştirilebilir. |
| Modül biçimi | Yalnızca ESM (`"type": "module"`). Tip tanımları (`.d.ts`) pakete dahildir. |
| Kimlik doğrulama | Gerekmez. Belediye sunucuları IP bazlı hız sınırı uygulayabilir. |

### Dokümantasyon

| Belge | İçerik |
| --- | --- |
| [Uç Nokta Referansı](docs/ENDPOINTS.md) | 6 ad alanındaki tüm metotlar, upstream URL'ler ve yardımcı dışa aktarımlar. |
| [CLI Kılavuzu](docs/CLI.md) | Komutlar, seçenekler, çıktı biçimleri, kabuk tamamlama ve çıkış kodları. |
| [MCP Kılavuzu](docs/MCP.md) | İstemci yapılandırmaları, araç şemaları ve güvenlik sınırları. |
| [Kod Örnekleri](docs/EXAMPLES.md) | REST, SOAP, CKANQueryBuilder, akış, sağlık kontrolü ve mock test örnekleri. |
| [Test Rehberi](tests/README.md) | Çevrimdışı birim, güvenlik, CLI, MCP ve canlı API test yapısı. |
| [Yol Haritası](ROADMAP.md) ve [Değişiklik Günlüğü](CHANGELOG.md) | Sürüm hedefleri ve yayımlanan değişiklikler. |
| [Web Sitesi](https://atacanymc.github.io/istanbul-open-data-js/) | Canlı CKAN/API deneme alanı, uç nokta kataloğu, CLI ve MCP sayfaları. |

---

## İçindekiler

- [Bir Bakışta](#bir-bakışta)
- [Sistem Mimarisi](#sistem-mimarisi)
- [Kurulum](#kurulum)
- [Hızlı Başlangıç](#hızlı-başlangıç)
  - [1. Programatik Kütüphane Kullanımı](#1-programatik-kütüphane-kullanımı)
  - [2. Terminal CLI Aracı](#2-terminal-cli-aracı)
  - [3. Model Context Protocol (MCP) Sunucusu](#3-model-context-protocol-mcp-sunucusu)
  - [4. Kararlılık ve Gelişmiş Özellikler](#4-kararlılık-ve-gelişmiş-özellikler)
- [Uç Nokta ve Servis Modülleri](#uç-nokta-ve-servis-modülleri)
- [Proje Dizin Yapısı](#proje-dizin-yapısı)
- [Geliştirme ve Test](#geliştirme-ve-test)
- [Teknik Sıkça Sorulan Sorular (FAQ)](#teknik-sıkça-sorulan-sorular-faq)
- [Katkıda Bulunma](#katkıda-bulunma)
- [Lisans](#lisans)

---

## Sistem Mimarisi

Kütüphane; uygulama kodları, komut satırı kullanıcıları ve yapay zeka ajanları için ortak bir `IstanbulClient` katmanı sunar. REST JSON uçları, İETT SOAP 1.1 servisleri ve CKAN v3 portalı aynı önbellek, yeniden deneme, zaman aşımı ve doğrulama hattından geçer.

```mermaid
flowchart LR
    App["Uygulama / SDK"] --> API["IstanbulAPI"]
    CLI["istanbul-cli"] --> Client["IstanbulClient"]
    MCP["istanbul-mcp"] --> API
    API --> Client
    Client --> Core["Cache · Retry · Timeout · Validation"]
    Core --> REST["api.ibb.gov.tr (REST JSON)"]
    Core --> SOAP["api.ibb.gov.tr/iett (SOAP 1.1)"]
    Core --> CKAN["data.ibb.gov.tr (CKAN v3)"]
```

---

## Kurulum

Depodan yerel kurulum ve derleme:

```bash
git clone https://github.com/AtaCanYmc/istanbul-open-data-js.git
cd istanbul-open-data-js
npm install
npm run build
```

---

## Hızlı Başlangıç

### 1. Programatik Kütüphane Kullanımı

```typescript
import { IstanbulAPI, toGeoJSON } from "istanbul-open-data-js";

const api = new IstanbulAPI({
    cache: true,
    retry: true,
    timeoutMs: 10_000,
});

// Anlık trafik yoğunluk indeksi (TKM)
const trafik = await api.trafik.getTrafikIndeksi();
console.log(`İstanbul: %${trafik.TI}, Anadolu: %${trafik.TI_An}, Avrupa: %${trafik.TI_Av}`);

// İSPARK otoparkları ve GeoJSON dönüşümü
const parklar = await api.ispark.getParklar();
const geojson = toGeoJSON(parklar);
console.log(`Otopark sayısı: ${geojson.features.length}`);

// Metro İstanbul hatları
const metro = await api.metro.getHatlar();
console.log(`Metro hat sayısı: ${metro.Data.length}`);

// İETT duyuruları (bağımlılıksız SOAP 1.1)
const duyurular = await api.iett.getDuyurular();
console.log(`Aktif duyuru sayısı: ${duyurular.length}`);

// İBB CKAN veri seti araması (597+ veri seti)
const katalog = await api.ckan.searchPackages("iski", { rows: 5 });
console.log(`Bulunan veri seti: ${katalog.count}`);
```

### 2. Terminal CLI Aracı

`istanbul-cli` ile İBB servislerini ve CKAN kataloğunu terminalden sorgulayabilirsiniz. Tüm komutlar `table`, `json`, `csv` ve `ndjson` çıktı biçimlerini destekler.

```bash
# CKAN kataloğunda arama
node dist/cli/index.js search iski --limit 5

# Veri setini ve kaynaklarını inceleme
node dist/cli/index.js inspect iski-duyurulari --format json

# İlçe bazlı İSPARK otopark durumu
node dist/cli/index.js ispark --district Kadıköy --limit 10

# Anlık İstanbul trafik yoğunluk indeksi
node dist/cli/index.js --compact trafik --format json

# Canlı İBB servis sağlığı ve şema kayması kontrolü
node dist/cli/index.js health

# Kabuk otomatik tamamlama betiği (bash | zsh | fish)
node dist/cli/index.js completion zsh
```

Ayrıntılı komut seçenekleri ve çıkış kodları için [CLI Kılavuzu](docs/CLI.md) sayfasına bakın.

### 3. Model Context Protocol (MCP) Sunucusu

`istanbul-mcp` sunucusunu Claude Desktop, Cursor veya diğer MCP istemcilerine ekleyebilirsiniz:

```json
{
  "mcpServers": {
    "istanbul-open-data": {
      "command": "node",
      "args": ["/path/to/istanbul-open-data-js/dist/mcp/index.js"]
    }
  }
}
```

Sunucu `search_datasets`, `inspect_dataset`, `query_datastore`, `summarize_datastore`, `list_endpoints` ve `call_endpoint` araçlarını sağlar. Detaylar için [MCP Kılavuzu](docs/MCP.md) sayfasını inceleyin.

### 4. Kararlılık ve Gelişmiş Özellikler

#### Önbellek, Yeniden Deneme, Zaman Aşımı ve Doğrulama

```typescript
import {
    ApiError,
    IstanbulAPI,
    TimeoutError,
    checkApiHealth,
    createObjectValidator,
} from "istanbul-open-data-js";

const api = new IstanbulAPI({
    cache: { defaultTtlMs: 60_000, maxItems: 300 },
    timeoutMs: 8_000,
    retry: { retries: 3, baseDelayMs: 300, maxDelayMs: 3_000, jitter: true },
});

const trafficValidator = createObjectValidator({
    TI: { type: "number" },
    TI_An: { type: "number" },
    TI_Av: { type: "number" },
});

try {
    const data = await api.trafik.getTrafikIndeksi({ validate: trafficValidator });
    console.log(data);
} catch (error) {
    if (error instanceof TimeoutError) {
        console.error("Zaman aşımı:", error.timeoutMs);
    } else if (error instanceof ApiError) {
        console.error("HTTP hatası:", error.status);
    }
}

// 5 İBB servisinde erişilebilirlik ve şema kayması kontrolü
const health = await checkApiHealth(api);
console.log(health.overallStatus, health.results);
```

#### CKAN Sorgu Oluşturucu, Sayfalama ve Akış

```typescript
import { IstanbulAPI, IstanbulClient, collectPages, paginateDatastore, streamCSVRows } from "istanbul-open-data-js";

const api = new IstanbulAPI();
const sayfa = await api.ckan
    .query("RESOURCE_UUID")
    .where("ILCE", "KADIKÖY")
    .sort("_id", "desc")
    .page(1, 25)
    .execute();

const client = new IstanbulClient();
const tumKayitlar = await collectPages(paginateDatastore(client, "RESOURCE_UUID", { pageSize: 100, maxItems: 500 }));
for await (const row of streamCSVRows(client, "https://data.ibb.gov.tr/.../data.csv", { maxRows: 50 })) {
    console.log(row);
}
```

---

## Uç Nokta ve Servis Modülleri

| Modül | Ad Alanı | Protokol | Başlıca Metotlar |
| --- | --- | --- | --- |
| CKAN Portalı | `api.ckan` | REST JSON (CKAN v3) | `searchPackages`, `getPackage`, `listPackages`, `query`, `searchDatastore`, `dumpDatastore`, `getResource`, `getOrganization`, `getGroup`, `getTag`, `getPortalStatus` |
| İSPARK | `api.ispark` | REST JSON | `getParklar`, `getParkDetay`, `getIsbikeIstasyonlari` |
| Metro İstanbul | `api.metro` | REST JSON (GET/POST) | `getHatlar`, `getIstasyonlar`, `getHatIstasyonlari`, `getHatYonleri`, `getIstasyonYonleri`, `getSeferSaatleri`, `getHizmetDurumlari`, `getDuyurular`, `getBiletFiyatlari`, `getArizaliEkipmanlar` (+10 uç) |
| İETT | `api.iett` | SOAP 1.1 (`_json`) | `getDuraklar`, `getHatlar`, `getGarajlar`, `getFiloAracKonumlari`, `getHatOtobusKonumlari`, `getBozukSatihlar`, `getKazaLokasyonlari`, `getPlanlananSeferSaatleri`, `getDuyurular`, `getAkaryakitTuketimi` |
| Hava Kalitesi | `api.havaKalitesi` | REST JSON | `getIstasyonlar`, `getIstasyonVerisi` |
| TKM Trafik | `api.trafik` | REST JSON | `getTrafikIndeksi`, `getTrafikIndeksiGecmisi`, `getSinyalizeKavsaklar` |

Tüm metot imzaları için [Uç Nokta Referansı](docs/ENDPOINTS.md) sayfasına bakın.

---

## Proje Dizin Yapısı

```text
istanbul-open-data-js/
├── assets/                   # SVG logo ve statik görseller
├── docs/                     # ENDPOINTS, CLI, MCP, EXAMPLES referansları
├── scripts/                  # GitHub Pages statik site üreticisi (build-site.js)
├── site/                     # Üretilen GitHub Pages sitesi (index.html, docs, llms.txt)
├── src/
│   ├── cli/                  # istanbul-cli komut satırı aracı
│   ├── common/               # cache, errors, monitoring, retry, testing, transport, utils
│   ├── endpoints/            # ckan, ispark, metro, iett, havaKalitesi, trafik
│   ├── mcp/                  # istanbul-mcp stdio sunucusu
│   ├── client.ts             # IstanbulClient çekirdeği
│   └── index.ts              # Ana kütüphane giriş noktası
└── tests/                    # Çevrimdışı birim, güvenlik, CLI, MCP ve canlı entegrasyon testleri
```

---

## Geliştirme ve Test

```bash
make check             # build + typecheck + lint + test
npm run test:coverage  # Kapsam raporu ile çevrimdışı testler
npm run test:live      # Canlı İBB API entegrasyon testleri (LIVE_API_TESTS=1)
npm run site:build     # site/ dizinini docs/ üzerinden yeniden üretir
npm run site:serve     # Yerel önizleme (http://localhost:8080)
```

---

## Teknik Sıkça Sorulan Sorular (FAQ)

- **İETT SOAP servisleri için ek bir XML kütüphanesi gerekiyor mu?** Hayır. `src/common/transport/soap.ts` standart `fetch` üzerinden hafif SOAP 1.1 zarfı üretir ve İETT'nin `_json` metot çıktısını doğrudan ayrıştırır.
- **Canlı testler neden varsayılan `npm test` içinde çalışmıyor?** Belediye sunucularının hız sınırı veya geçici kesintilerinin CI'yı kırmaması için `npm test` tamamen çevrimdışıdır; canlı testler `LIVE_API_TESTS=1 npm run test:live` ile çalıştırılır.
- **Tarayıcıda `api.ibb.gov.tr` CORS hatası verirse ne yapılmalı?** CKAN uçları tarayıcıda JSONP ile çalışır; `api.ibb.gov.tr` uçları için sunucu tarafı (Node.js, CLI, MCP veya backend proxy) kullanımı önerilir.

---

## Katkıda Bulunma

Katkı kuralları, commit biçimi ve PR kontrol listesi için [CONTRIBUTING.md](CONTRIBUTING.md) ve güvenlik bildirimleri için [SECURITY.md](SECURITY.md) dosyalarını inceleyin.

---

## Lisans

Bu proje [Apache-2.0](LICENSE) lisansı ile dağıtılmaktadır. İstanbul Büyükşehir Belediyesi ile resmi bağlantısı bulunmayan bağımsız açık kaynak projesidir.
