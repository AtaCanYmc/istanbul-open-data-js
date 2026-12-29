# CLI Kılavuzu

`istanbul-cli`, İBB Açık Veri Portalı'nı ve canlı servisleri terminalden sorgular.

## Kurulum

Kurmadan çalıştırma:

```bash
npx -y -p istanbul-open-data-js istanbul-cli trafik
```

Genel kurulum:

```bash
npm install --global istanbul-open-data-js
istanbul-cli --help
```

> **Sürüm notu:** 0.3.0 ve önceki sürümlerde kurulu `istanbul-cli` komutu çıktı vermeden kapanır. Çözüm için [sorun giderme](TROUBLESHOOTING.md) sayfasına bakın.

## Genel Seçenekler

| Seçenek | Açıklama |
| :--- | :--- |
| `--timeout <ms>` | İstek zaman aşımı süresi (milisaniye). |
| `--pretty` | JSON çıktısını girintili biçimde yazdırır (varsayılan). |
| `--compact` | JSON çıktısını tek satır sıkıştırılmış biçimde yazdırır (`--pretty` ile birlikte kullanılamaz). |
| `-V, --version` | Paket sürümünü yazdırır. |

## Çıktı Biçimleri (`-f, --format`)

Tüm veri komutları dört biçimi destekler.

| Biçim | Kullanım |
| :--- | :--- |
| `table` | Terminalde okuma. Varsayılan biçimdir ve en fazla altı sütun gösterir. |
| `json` | `jq` ve benzeri araçlara aktarım. |
| `csv` | Hesap tablosuna aktarım. |
| `ndjson` | Satır satır işleme ve günlük hatları. |

```bash
istanbul-cli ispark --district Kadıköy --format csv > kadikoy-otopark.csv
istanbul-cli --compact trafik --format json | jq .TI
```

## Komutlar

### `search <query>`

İBB CKAN kataloğunda veri seti arar.

| Seçenek | Varsayılan | Açıklama |
| :--- | :--- | :--- |
| `-l, --limit <number>` | `10` | Gösterilecek azami sonuç. |
| `--offset <number>` | `0` | Başlangıç indeksi. |

```bash
istanbul-cli search iski --limit 5
istanbul-cli search metro --offset 5 --format json
```

### `inspect <dataset>`

Veri setinin meta verilerini ve kaynak listesini gösterir.

```bash
istanbul-cli inspect iski-duyurulari
istanbul-cli inspect iski-duyurulari --format csv
```

### `datastore <resource_id>`

Aktif bir CKAN Datastore kaynağındaki kayıtları sorgular.

| Seçenek | Varsayılan | Açıklama |
| :--- | :--- | :--- |
| `-l, --limit <number>` | `10` | Kayıt sınırı. |
| `--offset <number>` | `0` | Başlangıç indeksi. |
| `-q, --query <string>` |  | Tam metin araması. |
| `--filter <field=value>` |  | Alan eşitliği. Birden çok kez verilebilir. |

```bash
istanbul-cli datastore 4fdf9c2f-2e27-41d8-baf7-f106bc2efeb7 --limit 20 --query arıtma
istanbul-cli datastore 4fdf9c2f-2e27-41d8-baf7-f106bc2efeb7 --filter _id=1 --format ndjson
```

### `stats <resource_id>`

Datastore kaynağının toplam kayıt sayısını, alan şemasını ve isteğe bağlı alan değer dağılımını özetler.

| Seçenek | Varsayılan | Açıklama |
| :--- | :--- | :--- |
| `--by <field>` |  | Değer dağılımı hesaplanacak alan. |
| `-l, --limit <number>` | `1000` | Dağılım için okunacak azami kayıt. |

```bash
istanbul-cli stats 4fdf9c2f-2e27-41d8-baf7-f106bc2efeb7 --by Baslik --limit 500
```

### `ispark`

İSPARK otoparklarını ve anlık boş kapasitelerini listeler.

| Seçenek | Varsayılan | Açıklama |
| :--- | :--- | :--- |
| `-d, --district <ilce>` |  | İlçe filtresi. |
| `-l, --limit <number>` | `15` | Gösterilecek kayıt sınırı. |

```bash
istanbul-cli ispark --district Kadıköy --limit 10
istanbul-cli ispark --format csv
```

### `trafik`

Anlık İstanbul, Anadolu ve Avrupa yakası trafik yoğunluk indeksini gösterir.

```bash
istanbul-cli trafik
istanbul-cli --compact trafik --format json
```

### `health`

Varsayılan İBB problarını çalıştırarak erişilebilirlik, gecikme ve şema kayması raporu üretir.

```bash
istanbul-cli health
istanbul-cli health --format json
```

### `completion <shell>`

`bash`, `zsh` veya `fish` için kabuk tamamlama betiği üretir.

```bash
istanbul-cli completion zsh > ~/.istanbul-cli.zsh
echo 'source ~/.istanbul-cli.zsh' >> ~/.zshrc
```

## Çıkış Kodları

| Kod | Anlam |
| :--- | :--- |
| `0` | Başarılı |
| `1` | Upstream API veya çalışma zamanı hatası |
| `2` | Geçersiz komut satırı argümanı |
