# Sorun Giderme

## `npx istanbul-cli` hiçbir çıktı vermiyor

0.3.0 ve önceki sürümlerde `istanbul-cli` ve `istanbul-mcp`, npm'in oluşturduğu sembolik bağlantı üzerinden çalıştırıldığında sessizce kapanır. Paketi güncelleyin:

```bash
npm install istanbul-open-data-js@latest
```

Eski sürümde kalmanız gerekiyorsa betiği doğrudan çalıştırın:

```bash
node node_modules/istanbul-open-data-js/dist/cli/index.js trafik
```

## Tarayıcıda CORS hatası

`api.ibb.gov.tr` CORS başlığı döndürmez. İSPARK, Metro, İETT, Trafik ve Hava Kalitesi metotlarını Node.js tarafında çağırın. `api.ckan` metotları tarayıcıda JSONP ile çalışır.

## `require() of ES Module` veya `ERR_REQUIRE_ESM`

Paket yalnızca ESM olarak dağıtılır. Dosya uzantısını `.mjs` yapın veya `package.json` dosyanıza `"type": "module"` ekleyin. CommonJS içinden dinamik `import()` kullanabilirsiniz.

## `TimeoutError` veya `HTTP 429`

Belediye servisleri yoğun saatlerde yavaşlayabilir veya istek sayısını sınırlayabilir. `timeoutMs` değerini artırın, `retry: true` ile yeniden denemeyi ve `cache: true` ile önbelleği açın. Ayrıntılar [yapılandırma](CONFIGURATION.md) sayfasındadır.

## Servis çalışıyor mu?

```bash
istanbul-cli health
```

Komut beş servisi yoklar. Erişilebilirlik, gecikme, kayıt sayısı ve beklenen alanlardaki eksikleri raporlar.

## Datastore sorgusu 404 döndürüyor

Her CKAN kaynağının Datastore tablosu yoktur. `istanbul-cli inspect <veri-seti>` ile kaynakları listeleyin ve Datastore'u aktif olan bir kaynağın UUID değerini kullanın. Datastore'u olmayan CSV dosyaları için [`streamCSVRows`](EXAMPLES.md#büyük-csv-dosyalarını-satır-satır-okuma) kullanın.
