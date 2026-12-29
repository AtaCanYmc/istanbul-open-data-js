# Kod Örnekleri

Örnekler canlı İBB servislerine bağlanır ve API anahtarı istemez. Her blok tek başına çalışan bir ESM dosyasıdır.

## Boş yeri olan otoparkları GeoJSON'a çevirme

```ts
import { IstanbulAPI, toGeoJSON } from "istanbul-open-data-js";

const api = new IstanbulAPI({ cache: true, retry: true });
const parklar = await api.ispark.getParklar();
const musait = parklar.filter((p) => p.isOpen === 1 && p.emptyCapacity > 0);

const geojson = toGeoJSON(musait);
console.log(`Boş yeri olan otopark: ${geojson.features.length}`);
```

`toGeoJSON` çıktısı Leaflet, MapLibre ve QGIS gibi araçlarda doğrudan kullanılabilir. Koordinatı olmayan kayıtları atlar.

## Bir hattın otobüslerini izleme

```ts
import { IstanbulAPI } from "istanbul-open-data-js";

const api = new IstanbulAPI({ timeoutMs: 15_000, retry: true });
const otobusler = await api.iett.getHatOtobusKonumlari("500T");
const duyurular = await api.iett.getDuyurular();

console.log(`500T hattında ${otobusler.length} araç, ağ genelinde ${duyurular.length} duyuru`);
```

İETT servisleri SOAP 1.1 kullanır. İstemci zarfı oluşturur ve yanıtı ayrıştırır, ek bir XML kütüphanesi gerekmez.

## Datastore sorgulama

```ts
import { IstanbulAPI } from "istanbul-open-data-js";

// İSKİ 2023 Yılı Duyuruları
const kaynak = "4fdf9c2f-2e27-41d8-baf7-f106bc2efeb7";

const api = new IstanbulAPI();
const sonuc = await api.ckan.query(kaynak).search("arıtma").sort("_id", "desc").page(1, 5).execute();

console.log(sonuc.total, sonuc.records);
```

Alan eşitliği için `.where("ALAN", "değer")`, sütun seçimi için `.fields(["ALAN"])` kullanın. Kaynak UUID'lerini `istanbul-cli inspect <veri-seti>` ile bulabilirsiniz.

## Tüm sayfaları toplama

```ts
import { IstanbulClient, collectPages, paginateDatastore } from "istanbul-open-data-js";

const client = new IstanbulClient({ retry: true });
const sayfalar = paginateDatastore(client, "4fdf9c2f-2e27-41d8-baf7-f106bc2efeb7", {
    pageSize: 20,
    maxItems: 50,
});

const kayitlar = await collectPages(sayfalar);
console.log(`Toplanan kayıt: ${kayitlar.length}`);
```

Kayıtları bellekte biriktirmek istemiyorsanız `paginateDatastore` sonucunu `for await` ile sayfa sayfa işleyin.

## Büyük CSV dosyalarını satır satır okuma

```ts
import { IstanbulAPI, IstanbulClient, streamCSVRows } from "istanbul-open-data-js";

// Atık Tesisleri veri setinin CSV kaynağı
const api = new IstanbulAPI();
const kaynak = await api.ckan.getResource("2f48973e-b8c1-468a-b03d-4c76dfa33926");

const client = new IstanbulClient();
for await (const satir of streamCSVRows(client, String(kaynak.url), { delimiter: ",", maxRows: 3 })) {
    console.log(satir);
}
```

İBB CSV dosyalarında ayırıcı `;` veya `,` olabilir. Varsayılan `;` değeridir.

## Servis sağlığını ve şema kaymasını izleme

```ts
import { IstanbulAPI, checkApiHealth } from "istanbul-open-data-js";

const api = new IstanbulAPI({ timeoutMs: 10_000 });
const rapor = await checkApiHealth(api);

for (const servis of rapor.results) {
    console.log(servis.name, servis.status, `${servis.latencyMs} ms`, servis.missingFields);
}
```

## Ağ kullanmadan test yazma

```ts
import { IstanbulAPI, createMockClient } from "istanbul-open-data-js";

const { fetch } = createMockClient([
    { match: "TrafficIndex", response: { json: { TI: 45, TI_An: 40, TI_Av: 48 } } },
]);

const api = new IstanbulAPI({ fetch });
const trafik = await api.trafik.getTrafikIndeksi();
console.log(trafik.TI); // 45
```
