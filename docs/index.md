# istanbul-open-data-js

İstanbul Büyükşehir Belediyesi (İBB) Açık Veri Portalı (`data.ibb.gov.tr`) ve canlı belediye servisleri (`api.ibb.gov.tr`) için geliştirilmiş TypeScript/JavaScript istemci kütüphanesi, terminal CLI aracı (`istanbul-cli`) ve Model Context Protocol sunucusu (`istanbul-mcp`).

> Canlı tarayıcı CKAN arama demosu için [Ana Sayfa / Canlı Demo](https://atacanymc.github.io/istanbul-open-data-js/#playground) sayfasını ziyaret edebilirsiniz.

## Kurulum

```bash
git clone https://github.com/AtaCanYmc/istanbul-open-data-js.git
cd istanbul-open-data-js
npm install
npm run build
```

## Hızlı Başlangıç

```ts
import { IstanbulAPI, toGeoJSON } from "istanbul-open-data-js";

const api = new IstanbulAPI({
    cache: true,
    retry: true,
    timeoutMs: 10_000,
});

const trafik = await api.trafik.getTrafikIndeksi();
const parklar = await api.ispark.getParklar();
const geojson = toGeoJSON(parklar);
const katalog = await api.ckan.searchPackages("iski", { rows: 5 });

console.log(trafik.TI, geojson.features.length, katalog.count);
```

## Dokümantasyon Bölümleri

| Bölüm | İçerik |
| :--- | :--- |
| [Uç Nokta Referansı](ENDPOINTS.md) | 6 servis ad alanındaki tüm REST, SOAP 1.1 ve CKAN v3 metotları ile yardımcı dışa aktarımlar. |
| [Kod Örnekleri](EXAMPLES.md) | İSPARK, İETT SOAP, `CKANQueryBuilder`, akış (streaming), sağlık kontrolü ve mock test örnekleri. |
| [CLI Kılavuzu](CLI.md) | `istanbul-cli` komutları, çıktı biçimleri (`table`, `json`, `csv`, `ndjson`) ve çıkış kodları. |
| [MCP Sunucusu](MCP.md) | Claude Desktop, Cursor ve diğer MCP istemcileri için yapılandırma, araç şemaları ve güvenlik sınırları. |
