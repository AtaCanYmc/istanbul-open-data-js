# Katkı Rehberi

`istanbul-open-data-js` projesine katkı sağlamak için aşağıdaki kuralları takip edin.

## Geliştirme Ortamı

Gereksinim: Node.js >= 22.12.0.

```bash
npm install
make check
```

`make check` sırasıyla `build`, `typecheck`, `lint` ve çevrimdışı `test` adımlarını çalıştırır.

## Dal ve Commit Kuralları

- Dal adları: `feat/<kisa-ad>`, `fix/<kisa-ad>`, `docs/<kisa-ad>`, `chore/<kisa-ad>`.
- Commit mesajları Conventional Commits biçiminde olmalıdır:
  - `feat(iett): güzergah sorgu metodu eklendi`
  - `fix(cli): geçersiz limit argümanı hata kodu düzeltildi`
  - `docs(mcp): araç şemaları güncellendi`
  - `test(security): SOAP XML kaçış testleri eklendi`

## Yeni Endpoint Ekleme

1. `src/endpoints/<modul>.ts` dosyasını oluşturun ve `export function <modul>(client: IstanbulClient)` kalıbını kullanın.
2. Modülü `src/index.ts` içindeki `IstanbulAPI` sınıfına `public readonly` alan olarak bağlayın ve tiplerini dışa aktarın.
3. Çevrimdışı birim testini `tests/` altına ekleyin (gerçek ağ çağrısı yapmadan `createMockClient` veya mock `fetch` kullanın).
4. Yeni metotları [docs/ENDPOINTS.md](docs/ENDPOINTS.md) dosyasına ve `site/index.html` içindeki metot listesine ekleyin. `tests/docs.test.ts` eksikleri yakalar.

## Dokümantasyon ve Site

`docs/` MkDocs ile derlenir. `site/index.html` elle yazılan tanıtım sayfasıdır.

```bash
pip install -r requirements-docs.txt
npm run docs:serve   # docs/ için canlı önizleme
npm run docs:build   # site/docs/ dizinine katı derleme
npm run site:serve   # tanıtım sayfası ve derlenen dokümanlar, http://localhost:8080
```

## Kod Biçimi

- TypeScript ESM (`"type": "module"`), `strict: true`, göreli importlarda `.js` uzantısı zorunludur.
- Prettier ayarları: 4 boşluk girinti, çift tırnak, noktalı virgül, 120 karakter satır genişliği.
- Biçimlendirme için `npm run format`, doğrulama için `npm run lint` kullanın.

## Pull Request Kontrol Listesi

- `npm run build` ve `npm run typecheck` hatasız tamamlandı.
- `npm run lint` uyarı veya hata vermiyor.
- `npm test` tüm çevrimdışı testleri geçiriyor.
- Yeni veya değişen davranışlar ilgili dokümanlara işlendi.
