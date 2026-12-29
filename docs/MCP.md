# MCP Sunucusu Rehberi (`istanbul-mcp`)

`istanbul-mcp`, Model Context Protocol (MCP) uyumlu yapay zeka istemcilerinin (Claude Desktop, Cursor, Windsurf, Antigravity vb.) İBB Açık Veri servislerini standart stdio üzerinden çağırmasını sağlar.

## Başlatma

```bash
npm run build
node dist/mcp/index.js
```

## İstemci Yapılandırması Örneği

```json
{
  "mcpServers": {
    "istanbul-open-data": {
      "command": "node",
      "args": ["/path/to/istanbul-open-data-js/dist/mcp/index.js"]
    }
  }
}
```

## Sunulan Araçlar

| Araç | Açıklama | Zorunlu Parametreler |
| :--- | :--- | :--- |
| `search_datasets` | İBB CKAN veri seti kataloğunda arama yapar (`limit`, `offset`, `fq`, `sort` destekli). | `query` |
| `inspect_dataset` | Veri setini, kaynaklarını ve aktif Datastore kaynaklarının alan şemalarını döndürür. | `dataset` |
| `query_datastore` | Datastore kaynağını `query`, `filters`, `fields`, `sort`, `limit`, `offset` ile sorgular. | `resource_id` |
| `summarize_datastore` | Toplam kayıt sayısını, alan listesini ve isteğe bağlı `group_by` frekans dağılımını özetler. | `resource_id` |
| `list_endpoints` | `IstanbulAPI` üzerinde çağrılabilir tüm `namespace.method` listesini döndürür. | - |
| `call_endpoint` | Belirli bir servis metodunu pozisyonel `args` dizisiyle çağırır. | `namespace`, `endpoint_name` |

## Güvenlik ve Yanıt Sınırları

- `call_endpoint` yalnızca `IstanbulAPI` üzerindeki izinli kendi özelliklerine erişir; `__proto__`, `constructor`, `prototype`, `client`, `cache`, `clearCache` engellenir.
- `query_datastore` en fazla 50 filtre, 50 alan ve 100 kayıt limitiyle sınırlandırılmıştır.
- Araç yanıt boyutu 64 KB (`65536` bayt) ile sınırlandırılmıştır; sınırı aşan sorgular `RESPONSE_TOO_LARGE` hata kodu döndürür.
