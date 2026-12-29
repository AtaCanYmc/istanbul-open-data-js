# Güvenlik Politikası

## Desteklenen Sürümler

| Sürüm | Destek Durumu |
| :--- | :--- |
| Yayımlanan son sürüm | Destekleniyor |
| Önceki sürümler | Son sürüme yükseltin |

## Yerleşik Güvenlik Kontrolleri

- **SSRF ve Path Traversal Koruması:** `IstanbulClient.get`, `postSOAP` ve `getCKAN` metotları `..` içeren veya `http:`/`file:` gibi harici şema taşıyan göreli yolları reddeder.
- **SOAP XML Enjeksiyon Koruması:** `buildSoapEnvelope` metot ve parametre adlarını katı tanımlayıcı deseniyle doğrular, parametre değerlerini XML kaçışından geçirir.
- **CSV Prototype Pollution Koruması:** `parseCsvRow` fonksiyonu `__proto__`, `constructor` ve `prototype` başlıklarını atlar.
- **MCP Araç Sınırları:** `istanbul-mcp` sunucusu dahili özellikleri (`client`, `cache`, `clearCache`, `__proto__`, `constructor`, `prototype`) engeller, filtre/alan sayılarını ve yanıt boyutunu (64 KB) sınırlar.
- **Güvenilmeyen CSV URL'leri:** `IstanbulClient.getCSV(url)` mutlak URL kabul eder; kullanıcıdan doğrudan gelen güvenilmeyen URL'ler doğrulanmadan geçirilmemelidir.

## Güvenlik Açığı Bildirimi

Bir güvenlik açığı tespit ettiğinizde lütfen herkese açık Issue açmayın. Ayrıntıları ve yeniden üretme adımlarını doğrudan proje sorumlusuna e-posta ile (`atacanymc@gmail.com`) veya GitHub Private Vulnerability Reporting üzerinden iletin.
