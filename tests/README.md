# Test Rehberi

Test paketi Vitest ile çalışır ve çevrimdışı birim testleri ile canlı İBB API entegrasyon testlerini ayırır.

## Komutlar

```bash
npm test               # Çevrimdışı birim testleri (tests/integration/ hariç)
npm run test:watch     # İzleme modu
npm run test:coverage  # V8 kapsam raporu ile çevrimdışı testler
npm run test:live      # Canlı İBB API testleri (LIVE_API_TESTS=1)
npm run test:all       # Tüm testler (canlı dahil)
```

## Test Dosyaları

- `tests/api.test.ts`: İstemci ve 6 endpoint modülü (`ispark`, `metro`, `iett`, `havaKalitesi`, `trafik`, `ckan`) ile GeoJSON ve SOAP yardımcıları.
- `tests/client_and_endpoints.test.ts`: `IstanbulClient` kenar durumları, tarayıcı transport modları, önbellek izolasyonu, CKAN, `CKANQueryBuilder` ve İETT SOAP testleri.
- `tests/expanded_endpoints.test.ts`: `client.post()` ve genişletilmiş Metro, İETT, Trafik, İSPARK/İSBİKE, CKAN uçları ile MCP otomatik keşif testleri.
- `tests/transport_jsonp_soap.test.ts`: Güvenli JSONP ve SOAP zarf/ayrıştırma/hata testleri.
- `tests/common_utils_and_middleware.test.ts`: Retry middleware, hata sınıfları, `MemoryCache`, `createMockClient`, CSV, GeoJSON, doğrulama, sayfalama, `ReadableStream` akış ve sağlık kontrolü testleri.
- `tests/p0_reliability.test.ts`: Zaman aşımı, `AbortSignal`, `Retry-After` destekli yeniden deneme, önbellek modları, şema doğrulama, logger ve interceptor testleri.
- `tests/security.test.ts`: Path traversal, SSRF, SOAP XML enjeksiyonu, CSV prototype pollution ve resource ID kodlama testleri.
- `tests/monitoring_streaming.test.ts`: `checkApiHealth`, şema kayması tespiti, sayfalama ve CSV/NDJSON akış testleri.
- `tests/cli.test.ts` ve `tests/cli_comprehensive.test.ts`: `istanbul-cli` tüm komutları, çıktı biçimleri, hata durumları ve çıkış kodları.
- `tests/mcp.test.ts` ve `tests/mcp_comprehensive.test.ts`: `InMemoryTransport` üzerinden uçtan uca `istanbul-mcp` protokol, boyut sınırı ve güvenlik testleri.
- `tests/entrypoint.test.ts`: CLI ve MCP betiklerinin npm sembolik bağlantısı üzerinden başlatılması.
- `tests/docs.test.ts`: `docs/ENDPOINTS.md` ve tanıtım sayfasındaki metot listelerinin `IstanbulAPI` ile eşleşmesi.
- `tests/integration/live-api.test.ts`: Yalnızca `LIVE_API_TESTS=1` ayarlandığında çalışan gerçek İBB servis testleri.

## Mock İstemci Kullanımı

Çevrimdışı testlerde global `fetch` yerine `createMockClient` kullanılması önerilir. Böylece testler paralel çalışırken birbirini etkilemez ve gecikme/iptal/hata senaryoları deterministik olarak sınanır.
