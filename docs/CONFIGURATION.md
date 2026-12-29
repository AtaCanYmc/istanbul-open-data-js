# Yapılandırma

`IstanbulAPI` ve `IstanbulClient` aynı seçenek nesnesini kabul eder. Önbellek, yeniden deneme ve zaman aşımı varsayılan olarak kapalıdır.

```ts
import { IstanbulAPI } from "istanbul-open-data-js";

const api = new IstanbulAPI({
    cache: { defaultTtlMs: 60_000, maxItems: 300 },
    retry: { retries: 3, baseDelayMs: 300, maxDelayMs: 3_000 },
    timeoutMs: 8_000,
});
```

## İstemci seçenekleri

| Seçenek | Tip | Varsayılan | Açıklama |
| :--- | :--- | :--- | :--- |
| `cache` | `boolean`, `MemoryCacheOptions` veya `CacheProvider` | kapalı | `true` değeri bellek içi önbelleği açar. |
| `retry` | `boolean` veya `RetryConfig` | kapalı | `true` değeri varsayılan yeniden deneme ayarlarını kullanır. |
| `timeoutMs` | `number` | yok | Her deneme için süre sınırı. JSONP isteklerinde değer verilmezse 10 saniye uygulanır. |
| `fetch` | `FetchLike` | global `fetch` | Proxy, izleme veya test için özel `fetch`. |
| `browserTransport` | `"jsonp"`, `"fetch"`, `"fetch-first"` | `"jsonp"` | Tarayıcıda CKAN isteklerinin taşıma yöntemi. |
| `responseValidator` | `ResponseValidator` | yok | Tüm yanıtlara uygulanan doğrulayıcı. |
| `logger` | `IstanbulLogger` | yok | `debug`, `info`, `warn` ve `error` kancaları. |
| `interceptors` | `IstanbulInterceptors` | yok | `onRequest`, `onResponse` ve `onError` kancaları. |
| `baseUrl` | `string` | `https://api.ibb.gov.tr/` | REST ve SOAP taban adresi. |
| `ckanBaseUrl` | `string` | `https://data.ibb.gov.tr/api/3/action/` | CKAN Action API adresi. |
| `ckanDumpBaseUrl` | `string` | `https://data.ibb.gov.tr/datastore/dump/` | Datastore dump adresi. |

## İstek seçenekleri

Her uç nokta metodu son argüman olarak `RequestOptions` alır. Bu değerler istemci ayarını yalnızca o istek için değiştirir.

| Seçenek | Açıklama |
| :--- | :--- |
| `timeoutMs` | İsteğe özel süre sınırı. `0`, istemci varsayılanını kapatır. |
| `signal` | İsteği ve yeniden deneme beklemesini iptal eden `AbortSignal`. |
| `validate` | İsteğe özel yanıt doğrulayıcısı. |
| `cache` | `"default"`: önbelleği oku ve yaz. `"reload"`: okumadan yenile. `"no-cache"`: okuma ve yazma. |

## İstek hattı

```mermaid
flowchart LR
    Call["Metot çağrısı"] --> Cache{"Önbellekte var mı?"}
    Cache -->|"evet"| Done["Tipli yanıt"]
    Cache -->|"hayır"| Fetch["Süre sınırlı istek"]
    Fetch -->|"geçici hata"| Wait["Bekle ve yeniden dene"]
    Wait --> Fetch
    Fetch -->|"başarılı"| Validate["Doğrula"]
    Validate --> Store["Önbelleğe yaz"]
    Store --> Done
    Fetch -->|"kalıcı hata"| Error["IstanbulError"]
```

Doğrulamadan geçmeyen yanıt önbelleğe yazılmaz.

## Önbellek

`MemoryCache` süreç belleğinde çalışır. Varsayılan ömür 5 dakika, varsayılan kapasite 500 kayıttır. Kapasite dolduğunda ilk eklenen kayıt silinir.

Anlık veriler için ömrü kısaltın veya istek bazında `cache: "reload"` kullanın:

```ts
import { IstanbulAPI } from "istanbul-open-data-js";

const api = new IstanbulAPI({ cache: { defaultTtlMs: 30_000 } });

const guncel = await api.trafik.getTrafikIndeksi({ cache: "reload" });
api.clearCache();
```

Redis veya dosya sistemi gibi bir depo için `get`, `set`, `delete` ve `clear` metotlarını taşıyan bir `CacheProvider` verebilirsiniz.

## Yeniden deneme

| `RetryConfig` alanı | Varsayılan | Açıklama |
| :--- | :--- | :--- |
| `retries` | `3` | Azami yeniden deneme sayısı. `0` kapatır. |
| `baseDelayMs` | `300` | Üstel geri çekilmenin ilk bekleme süresi. |
| `maxDelayMs` | `3000` | Denemeler arası bekleme tavanı. |
| `statusCodes` | `408, 429, 500, 502, 503, 504` | Yeniden denenecek HTTP kodları. |
| `jitter` | `true` | Beklemeye rastgele sapma ekler. |
| `maxRetryAfterMs` | `60000` | Sunucunun `Retry-After` başlığı için bekleme tavanı. |

## Hata yönetimi

Tüm SDK hataları `IstanbulError` sınıfından türer ve `code` ile `url` alanlarını taşır.

| Sınıf | `code` | Ek alanlar | Neden |
| :--- | :--- | :--- | :--- |
| `ApiError` | `HTTP_CLIENT_ERROR`, `HTTP_SERVER_ERROR`, `API_ERROR` | `status`, `retryable`, `retryAfterMs` | Sunucu başarısız HTTP kodu döndürdü. |
| `TimeoutError` | `TIMEOUT` | `timeoutMs` | İstek süre sınırını aştı. |
| `NetworkError` | `NETWORK_ERROR` | | Bağlantı kurulamadı. |
| `AbortError` | `ABORTED` | | İstek `AbortSignal` ile iptal edildi. |
| `ValidationError` | `VALIDATION_ERROR` | `details` | Yanıt beklenen şemaya uymadı. |

```ts
import { ApiError, IstanbulAPI, TimeoutError, createObjectValidator, type TrafikIndeksi } from "istanbul-open-data-js";

const api = new IstanbulAPI({ timeoutMs: 8_000, retry: true });

const trafikSemasi = createObjectValidator<TrafikIndeksi>({
    TI: { type: "number" },
    TI_An: { type: "number" },
    TI_Av: { type: "number" },
});

try {
    const trafik = await api.trafik.getTrafikIndeksi({ validate: trafikSemasi });
    console.log(trafik.TI);
} catch (error) {
    if (error instanceof TimeoutError) {
        console.error(`${error.timeoutMs} ms içinde yanıt gelmedi`);
    } else if (error instanceof ApiError) {
        console.error(`HTTP ${error.status}`, error.url);
    } else {
        throw error;
    }
}
```

## Tarayıcıda kullanım

`data.ibb.gov.tr` istekleri tarayıcıda varsayılan olarak JSONP ile gönderilir. `api.ibb.gov.tr` servisleri CORS başlığı döndürmediği için tarayıcıdan doğrudan çağrılamaz. Bu servisleri kendi sunucunuz üzerinden kullanın.
