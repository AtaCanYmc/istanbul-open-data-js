# CLI Rehberi (`istanbul-cli`)

`istanbul-cli`, İBB Açık Veri Portalı ve canlı servislerini terminalden sorgulamak için komut satırı arayüzü sağlar.

## Çalıştırma

```bash
npm run build
node dist/cli/index.js --help
```

Global kurulum yapıldığında doğrudan `istanbul-cli` komutu kullanılabilir.

## Genel Seçenekler

| Seçenek | Açıklama |
| :--- | :--- |
| `--timeout <ms>` | İstek zaman aşımı süresi (milisaniye). |
| `--pretty` | JSON çıktısını girintili biçimde yazdırır (varsayılan). |
| `--compact` | JSON çıktısını tek satır sıkıştırılmış biçimde yazdırır (`--pretty` ile birlikte kullanılamaz). |
| `-V, --version` | Paket sürümünü yazdırır. |

## Çıktı Biçimleri (`-f, --format`)

Tüm veri komutları şu biçimleri destekler: `table` (varsayılan), `json`, `csv`, `ndjson`.

## Komutlar

### `search <query>`

İBB CKAN kataloğunda veri seti arar.

```bash
node dist/cli/index.js search iski --limit 5
node dist/cli/index.js search metro --offset 5 --format json
```

### `inspect <dataset>`

Veri setinin meta verilerini ve kaynak listesini gösterir.

```bash
node dist/cli/index.js inspect iski-duyurulari
node dist/cli/index.js inspect iski-duyurulari --format csv
```

### `datastore <resource_id>`

Aktif bir CKAN Datastore kaynağındaki kayıtları sorgular.

```bash
node dist/cli/index.js datastore <RESOURCE_UUID> --limit 20 --query Kadıköy
node dist/cli/index.js datastore <RESOURCE_UUID> --filter ILCE=KADIKÖY --format ndjson
```

### `stats <resource_id>`

Datastore kaynağının toplam kayıt sayısını, alan şemasını ve isteğe bağlı alan değer dağılımını özetler.

```bash
node dist/cli/index.js stats <RESOURCE_UUID> --by ILCE --limit 500
```

### `ispark`

İSPARK otoparklarını ve anlık boş kapasitelerini listeler.

```bash
node dist/cli/index.js ispark --district Kadıköy --limit 10
node dist/cli/index.js ispark --format csv
```

### `trafik`

Anlık İstanbul, Anadolu ve Avrupa yakası trafik yoğunluk indeksini gösterir.

```bash
node dist/cli/index.js trafik
node dist/cli/index.js --compact trafik --format json
```

### `health`

Varsayılan İBB problarını çalıştırarak erişilebilirlik, gecikme ve şema kayması raporu üretir.

```bash
node dist/cli/index.js health
node dist/cli/index.js health --format json
```

### `completion <shell>`

`bash`, `zsh` veya `fish` için kabuk tamamlama betiği üretir.

```bash
node dist/cli/index.js completion zsh
```

## Çıkış Kodları

| Kod | Anlam |
| :--- | :--- |
| `0` | Başarılı |
| `1` | Upstream API veya çalışma zamanı hatası |
| `2` | Geçersiz komut satırı argümanı |
