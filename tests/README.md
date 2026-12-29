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
- `tests/p0_reliability.test.ts`: Zaman aşımı, `AbortSignal`, `Retry-After` destekli yeniden deneme, önbellek modları, şema doğrulama, logger ve interceptor testleri.
- `tests/security.test.ts`: Path traversal, SSRF, SOAP XML enjeksiyonu, CSV prototype pollution ve resource ID kodlama testleri.
- `tests/monitoring_streaming.test.ts`: `checkApiHealth`, şema kayması tespiti, sayfalama ve CSV/NDJSON akış testleri.
- `tests/cli.test.ts`: `istanbul-cli` komutları, çıktı biçimleri ve çıkış kodları.
- `tests/mcp.test.ts`: `InMemoryTransport` üzerinden uçtan uca `istanbul-mcp` protokol ve güvenlik testleri.
- `tests/integration/live-api.test.ts`: Yalnızca `LIVE_API_TESTS=1` ayarlandığında çalışan gerçek İBB servis testleri.

## Mock İstemci Kullanımı

Çevrimdışı testlerde global `fetch` yerine `createMockClient` kullanılması önerilir. Böylece testler paralel çalışırken birbirini etkilemez ve gecikme/iptal/hata senaryoları deterministik olarak sınanır.
