<p align="center">
  <a href="https://atacanymc.com.tr/istanbul-open-data-js/">
    <img src="site/assets/og.png" alt="istanbul-open-data-js: İstanbul'un açık verisi, tek bir TypeScript paketinde" width="860" />
  </a>
</p>

# istanbul-open-data-js

[![npm](https://img.shields.io/npm/v/istanbul-open-data-js)](https://www.npmjs.com/package/istanbul-open-data-js)
[![CI](https://github.com/AtaCanYmc/istanbul-open-data-js/actions/workflows/ci.yml/badge.svg)](https://github.com/AtaCanYmc/istanbul-open-data-js/actions/workflows/ci.yml)
[![Lisans](https://img.shields.io/badge/lisans-Apache--2.0-blue.svg)](LICENSE)

İstanbul Büyükşehir Belediyesi (İBB) Açık Veri Portalı ve canlı belediye servisleri için TypeScript istemcisi, terminal aracı ve MCP sunucusu. Otopark doluluğu, metro seferleri, otobüs konumları, trafik yoğunluğu ve hava kalitesi tek paketten sorgulanır. API anahtarı gerekmez.

[Web sitesi](https://atacanymc.com.tr/istanbul-open-data-js/) | [Dokümantasyon](https://atacanymc.com.tr/istanbul-open-data-js/docs/) | [English](README.en.md)

## Kurulum

```bash
npm install istanbul-open-data-js
```

Node.js 22.12 veya üzeri gerekir. Paket yalnızca ESM olarak dağıtılır, tip tanımları dahildir.

## Kullanım

### Kütüphane

```typescript
import { IstanbulAPI, toGeoJSON } from "istanbul-open-data-js";

const api = new IstanbulAPI({ cache: true, retry: true, timeoutMs: 10_000 });

// Anlık trafik yoğunluğu
const trafik = await api.trafik.getTrafikIndeksi();
console.log(`İstanbul %${trafik.TI}`);

// Boş yeri olan otoparklar, harita için GeoJSON
const parklar = await api.ispark.getParklar();
const harita = toGeoJSON(parklar.filter((p) => p.emptyCapacity > 0));
console.log(`${harita.features.length} otoparkta yer var`);

// 500T hattındaki otobüsler
const otobusler = await api.iett.getHatOtobusKonumlari("500T");
console.log(`${otobusler.length} araç seferde`);
```

### CLI

```bash
npx -y -p istanbul-open-data-js istanbul-cli ispark --district Kadıköy --limit 4
```

```text
┌──────┬──────────────────────────────────┬─────────┬─────┬──────────┬──────┐
│ id   │ ad                               │ ilce    │ bos │ kapasite │ acik │
├──────┼──────────────────────────────────┼─────────┼─────┼──────────┼──────┤
│ 1455 │ Bostancı Açık                    │ KADIKÖY │ 323 │ 394      │ Evet │
│ 1456 │ Bostancı Sahil-Cep Açık Otoparkı │ KADIKÖY │ 153 │ 192      │ Evet │
│ 1503 │ Cadde Bostan Açık Otoparkı       │ KADIKÖY │ 9   │ 66       │ Evet │
│ 2030 │ Dalyan Açık Otoparkı             │ KADIKÖY │ 0   │ 92       │ Evet │
└──────┴──────────────────────────────────┴─────────┴─────┴──────────┴──────┘
```

Diğer komutlar: `search`, `inspect`, `datastore`, `stats`, `trafik`, `health`, `completion`. Çıktı biçimleri: `table`, `json`, `csv`, `ndjson`.

### MCP sunucusu

Claude Desktop, Cursor ve diğer MCP istemcilerinin yapılandırmasına ekleyin:

```json
{
  "mcpServers": {
    "istanbul-open-data": {
      "command": "npx",
      "args": ["-y", "-p", "istanbul-open-data-js", "istanbul-mcp"]
    }
  }
}
```

> [!NOTE]
> 0.3.0 ve önceki sürümlerde kurulu `istanbul-cli` ve `istanbul-mcp` komutları çıktı vermeden kapanır. Eski sürümler için [sorun giderme](docs/TROUBLESHOOTING.md) sayfasına bakın.

## Servisler

| Ad alanı | Kapsam | Protokol | Metot |
| :--- | :--- | :--- | ---: |
| `api.ckan` | Veri seti kataloğu ve Datastore tabloları | CKAN v3 | 14 |
| `api.metro` | Hatlar, istasyonlar, sefer saatleri, hizmet durumu, arızalı ekipman | REST | 20 |
| `api.iett` | Otobüs konumları, duraklar, planlanan seferler, duyurular | SOAP 1.1 | 10 |
| `api.ispark` | Otopark kapasiteleri, tarifeler, İSBİKE istasyonları | REST | 3 |
| `api.trafik` | Yoğunluk indeksi, geçmişi, sinyalize kavşaklar | REST | 3 |
| `api.havaKalitesi` | Ölçüm istasyonları ve AQI değerleri | REST | 2 |

Tüm imzalar ve upstream adresleri [uç nokta referansındadır](docs/ENDPOINTS.md).

## Mimari

Üç arayüz aynı istemciyi kullanır. Önbellek, yeniden deneme, süre sınırı ve doğrulama seçenekleri tüm protokollerde aynı biçimde çalışır.

```mermaid
flowchart LR
    App["Uygulamanız"] --> API["IstanbulAPI"]
    MCP["istanbul-mcp"] --> API
    CLI["istanbul-cli"] --> Client["IstanbulClient"]
    API --> Client
    Client --> Core["Önbellek, yeniden deneme, süre sınırı, doğrulama"]
    Core --> Live["api.ibb.gov.tr: REST ve SOAP 1.1"]
    Core --> CKAN["data.ibb.gov.tr: CKAN v3"]
```

Tarayıcıda `api.ckan` JSONP ile çalışır. `api.ibb.gov.tr` CORS başlığı döndürmediği için diğer servisler sunucu tarafında çağrılmalıdır.

## Dokümantasyon

| Belge | İçerik |
| :--- | :--- |
| [Başlangıç](docs/index.md) | Kurulum, ilk istek ve arayüz seçimi |
| [Kod örnekleri](docs/EXAMPLES.md) | GeoJSON, SOAP, Datastore, sayfalama, CSV akışı, mock test |
| [Yapılandırma](docs/CONFIGURATION.md) | İstemci seçenekleri, önbellek, yeniden deneme, hata sınıfları |
| [CLI](docs/CLI.md) ve [MCP](docs/MCP.md) | Komutlar, araçlar, sınırlar |
| [Sorun giderme](docs/TROUBLESHOOTING.md) | Bilinen sorunlar ve çözümleri |
| [Yol haritası](ROADMAP.md) ve [değişiklik günlüğü](CHANGELOG.md) | Planlanan ve yayımlanan sürümler |

## Geliştirme

```bash
git clone https://github.com/AtaCanYmc/istanbul-open-data-js.git
cd istanbul-open-data-js
npm install
make check         # derleme, tip denetimi, lint ve çevrimdışı testler
npm run test:live  # canlı İBB servislerine karşı testler
```

Katkı kuralları [CONTRIBUTING.md](CONTRIBUTING.md), güvenlik bildirimi [SECURITY.md](SECURITY.md), test yapısı [tests/README.md](tests/README.md) dosyasındadır.

## Lisans

[Apache-2.0](LICENSE). İstanbul Büyükşehir Belediyesi ile resmi bağlantısı bulunmayan bağımsız bir projedir. Verilerin kullanım koşulları için [İBB Açık Veri Lisansı](https://data.ibb.gov.tr/license) geçerlidir.
