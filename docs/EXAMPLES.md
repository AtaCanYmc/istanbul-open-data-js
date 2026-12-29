# Kod Örnekleri

## 1. İSPARK Otoparkları ve GeoJSON Dönüşümü

```ts
import { IstanbulAPI, toGeoJSON } from "istanbul-open-data-js";

const api = new IstanbulAPI({ cache: true, retry: true });
const parklar = await api.ispark.getParklar();
const acikOtoparklar = parklar.filter((p) => p.isOpen === 1 && p.emptyCapacity > 0);
const geojson = toGeoJSON(acikOtoparklar);

console.log(`Açık otopark sayısı: ${geojson.features.length}`);
```

## 2. İETT Anlık Filo Konumu ve Duyurular (SOAP)

```ts
import { IstanbulAPI } from "istanbul-open-data-js";

const api = new IstanbulAPI({ timeoutMs: 15_000 });
const otobusler = await api.iett.getHatOtobusKonumlari("500T");
const duyurular = await api.iett.getDuyurular();

console.log(`500T hattında aktif araç: ${otobusler.length}`);
console.log(`Güncel duyuru sayısı: ${duyurular.length}`);
```

## 3. CKANQueryBuilder ve Sayfalama

```ts
import { IstanbulAPI, IstanbulClient, collectPages, paginateDatastore } from "istanbul-open-data-js";

const api = new IstanbulAPI();
const sonuc = await api.ckan
    .query("RESOURCE_UUID")
    .where("ILCE", "KADIKÖY")
    .sort("_id", "desc")
    .page(1, 25)
    .execute();

console.log(sonuc.records);

// Tüm sayfaları otomatik toplama
const client = new IstanbulClient();
const tumKayitlar = await collectPages(paginateDatastore(client, "RESOURCE_UUID", { pageSize: 100, maxItems: 500 }));
console.log(`Toplanan kayıt: ${tumKayitlar.length}`);
```

## 4. Büyük CSV Dosyalarını Akış (Stream) ile Okuma

```ts
import { IstanbulClient, streamCSVRows } from "istanbul-open-data-js";

const client = new IstanbulClient();
for await (const row of streamCSVRows(client, "https://data.ibb.gov.tr/dataset/.../resource/.../download/data.csv", {
    delimiter: ",",
    maxRows: 100,
})) {
    console.log(row);
}
```

## 5. Sağlık Kontrolü ve Şema Kayması Tespiti

```ts
import { IstanbulAPI, checkApiHealth } from "istanbul-open-data-js";

const api = new IstanbulAPI({ timeoutMs: 10_000 });
const report = await checkApiHealth(api);

console.log(report.overallStatus, report.results);
```

## 6. Deterministik Test İçin `createMockClient`

```ts
import { IstanbulAPI, createMockClient } from "istanbul-open-data-js";

const { fetch } = createMockClient([
    { match: "TrafficIndex", response: { json: { TI: 45, TI_An: 40, TI_Av: 48 } } },
]);

const api = new IstanbulAPI({ fetch });
const trafik = await api.trafik.getTrafikIndeksi();
console.log(trafik.TI); // 45
```
