# MCP Sunucusu

`istanbul-mcp`, Model Context Protocol istemcilerinin İBB açık verisini stdio üzerinden sorgulamasını sağlar. API anahtarı gerekmez.

> **Sürüm notu:** Aşağıdaki `npx` yapılandırması 0.3.0'dan sonraki sürümleri gerektirir. Eski sürümler için [kaynaktan çalıştırma](#kaynaktan-çalıştırma) yöntemini kullanın.

## İstemciye ekleme

Claude Desktop için `claude_desktop_config.json`, Cursor için `.cursor/mcp.json` dosyasına ekleyin ve uygulamayı yeniden başlatın:

```json
{
  "mcpServers": {
    "istanbul-open-data": {
      "command": "npx",
      "args": ["-y", "-p", "istanbul-open-data-js", "istanbul-mcp"]
    }
  }
}
```

Claude Code için:

```bash
claude mcp add istanbul-open-data -- npx -y -p istanbul-open-data-js istanbul-mcp
```

## Örnek sorular

- "Kadıköy'de şu an boş yeri olan İSPARK otoparkları hangileri?"
- "İSKİ'nin yayımladığı veri setlerini listele ve kaynaklarını incele."
- "500T hattındaki otobüsler şu an nerede?"

## Kaynaktan çalıştırma

```bash
git clone https://github.com/AtaCanYmc/istanbul-open-data-js.git
cd istanbul-open-data-js
npm install
npm run build
```

İstemci yapılandırmasında mutlak yolu kullanın:

```json
{
  "mcpServers": {
    "istanbul-open-data": {
      "command": "node",
      "args": ["/mutlak/yol/istanbul-open-data-js/dist/mcp/index.js"]
    }
  }
}
```

## Araçlar

| Araç | Açıklama | Zorunlu Parametreler |
| :--- | :--- | :--- |
| `search_datasets` | İBB CKAN veri seti kataloğunda arama yapar (`limit`, `offset`, `fq`, `sort` destekli). | `query` |
| `inspect_dataset` | Veri setini, kaynaklarını ve aktif Datastore kaynaklarının alan şemalarını döndürür. | `dataset` |
| `query_datastore` | Datastore kaynağını `query`, `filters`, `fields`, `sort`, `limit`, `offset` ile sorgular. | `resource_id` |
| `summarize_datastore` | Toplam kayıt sayısını, alan listesini ve isteğe bağlı `group_by` frekans dağılımını özetler. | `resource_id` |
| `list_endpoints` | `IstanbulAPI` üzerinde çağrılabilir tüm `namespace.method` listesini döndürür. | yok |
| `call_endpoint` | Belirli bir servis metodunu pozisyonel `args` dizisiyle çağırır. | `namespace`, `endpoint_name` |

## Güvenlik ve yanıt sınırları

- `call_endpoint` yalnızca `IstanbulAPI` üzerindeki izinli kendi özelliklerine erişir; `__proto__`, `constructor`, `prototype`, `client`, `cache`, `clearCache` engellenir.
- `query_datastore` en fazla 50 filtre, 50 alan ve 100 kayıt limitiyle sınırlandırılmıştır.
- Araç yanıt boyutu 64 KB (`65536` bayt) ile sınırlandırılmıştır; sınırı aşan sorgular `RESPONSE_TOO_LARGE` hata kodu döndürür.
