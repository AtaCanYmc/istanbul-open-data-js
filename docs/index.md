# Başlangıç

`istanbul-open-data-js`, İstanbul Büyükşehir Belediyesi (İBB) Açık Veri Portalı (`data.ibb.gov.tr`) ve canlı belediye servisleri (`api.ibb.gov.tr`) için bir TypeScript istemcisidir. Aynı paket `istanbul-cli` terminal aracını ve `istanbul-mcp` MCP sunucusunu da içerir. API anahtarı gerekmez.

## Kurulum

Node.js 22.12 veya üzeri gerekir. Paket yalnızca ESM olarak dağıtılır.

```bash
npm install istanbul-open-data-js
```

## İlk istek

`trafik.mjs` adlı bir dosya oluşturun:

```ts
import { IstanbulAPI } from "istanbul-open-data-js";

const api = new IstanbulAPI({ cache: true, retry: true, timeoutMs: 10_000 });

const trafik = await api.trafik.getTrafikIndeksi();
console.log(`İstanbul %${trafik.TI}, Anadolu %${trafik.TI_An}, Avrupa %${trafik.TI_Av}`);
```

```bash
node trafik.mjs
```

```text
İstanbul %62, Anadolu %60, Avrupa %63
```

Çıktı 29 Aralık 2026 saat 14.38'de alınmıştır. Değerler anlık olduğu için sizde farklı görünür.

## Hangi arayüzü kullanmalı?

| İhtiyaç | Arayüz | Sonraki adım |
| :--- | :--- | :--- |
| Uygulama veya betik içinde tipli veri | `IstanbulAPI` | [Kod örnekleri](EXAMPLES.md) |
| Terminalde hızlı sorgu, CSV veya NDJSON dışa aktarımı | `istanbul-cli` | [CLI kılavuzu](CLI.md) |
| Claude Desktop, Cursor ve diğer MCP istemcilerinden erişim | `istanbul-mcp` | [MCP sunucusu](MCP.md) |

## Servisler

| Ad alanı | Kaynak | Protokol | Metot |
| :--- | :--- | :--- | ---: |
| `api.ckan` | Açık Veri Portalı kataloğu ve Datastore | CKAN v3 | 14 |
| `api.metro` | Metro İstanbul | REST JSON | 20 |
| `api.iett` | İETT | SOAP 1.1 | 10 |
| `api.ispark` | İSPARK ve İSBİKE | REST JSON | 3 |
| `api.trafik` | Trafik Kontrol Merkezi (TKM) | REST JSON | 3 |
| `api.havaKalitesi` | Hava kalitesi istasyonları | REST JSON | 2 |

Metot imzaları ve upstream adresleri için [uç nokta referansına](ENDPOINTS.md) bakın. Önbellek, yeniden deneme ve hata yönetimi [yapılandırma](CONFIGURATION.md) sayfasındadır.
