<p align="center">
  <img src="assets/logo.svg" alt="istanbul-open-data-js logo" width="160" height="160" />
</p>

# istanbul-open-data-js

TypeScript and JavaScript client library, CLI tool, and Model Context Protocol (MCP) server for Istanbul Metropolitan Municipality (IBB) Open Data Portal (`data.ibb.gov.tr`) and live municipal services (`api.ibb.gov.tr`).

[![CI](https://github.com/AtaCanYmc/istanbul-open-data-js/actions/workflows/ci.yml/badge.svg)](https://github.com/AtaCanYmc/istanbul-open-data-js/actions/workflows/ci.yml)
[![Pages Deployment](https://github.com/AtaCanYmc/istanbul-open-data-js/actions/workflows/pages.yml/badge.svg)](https://github.com/AtaCanYmc/istanbul-open-data-js/actions/workflows/pages.yml)
[![License](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](LICENSE)
[![Node Version](https://img.shields.io/badge/Node-%3E%3D22.12.0-339933.svg)](https://nodejs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6.svg)](https://www.typescriptlang.org/)

[Türkçe](README.md) | [English](README.en.md) | [Live Demo & Documentation](https://atacanymc.github.io/istanbul-open-data-js/)

---

## At a Glance

| Component | Entrypoint | Scope |
| --- | --- | --- |
| Library | `import { IstanbulAPI } from "istanbul-open-data-js"` | 6 service namespaces (CKAN, ISPARK, Metro, IETT SOAP, Air Quality, TKM Traffic), `CKANQueryBuilder`, cache, retry, timeout, schema validation, health checks, streaming, and GeoJSON conversion. |
| CLI | `istanbul-cli` | `search`, `inspect`, `datastore`, `stats`, `ispark`, `trafik`, `health`, and `completion` commands with table, JSON, CSV, and NDJSON output. |
| MCP Server | `istanbul-mcp` | 6 MCP tools for CKAN discovery, Datastore queries, summaries, and dynamic endpoint calls. |

### Compatibility

| Environment | Requirement and behavior |
| --- | --- |
| Node.js | 22.12 or later. CI runs on Node 22.x and 24.x (`engines.node: >=22.12.0`). |
| Browser | Works with ESM bundlers. CKAN requests use safe JSONP by default; configurable via `browserTransport: "fetch"` or `"fetch-first"`. |
| Module format | ESM-only (`"type": "module"`). Type definitions (`.d.ts`) are bundled. |
| Authentication | None required. Upstream municipal servers may apply IP rate limiting. |

### Documentation

| Document | Contents |
| --- | --- |
| [Endpoint Reference](docs/ENDPOINTS.md) | All methods, upstream URLs, and exported helpers. |
| [CLI Guide](docs/CLI.md) | Commands, flags, output formats, shell completion, and exit codes. |
| [MCP Guide](docs/MCP.md) | Client configuration, tool schemas, and security limits. |
| [Code Examples](docs/EXAMPLES.md) | Runnable TypeScript snippets for REST, SOAP, CKAN, streaming, and health checks. |
| [Testing Guide](tests/README.md) | Offline unit, security, CLI, MCP, and live API test suites. |
| [Roadmap](ROADMAP.md) & [Changelog](CHANGELOG.md) | Planned milestones and release history. |
| [Website](https://atacanymc.github.io/istanbul-open-data-js/) | Interactive CKAN demo, endpoint catalog, CLI, and MCP pages. |

---

## Quick Start

```typescript
import { IstanbulAPI, checkApiHealth, toGeoJSON } from "istanbul-open-data-js";

const api = new IstanbulAPI({
    cache: true,
    retry: true,
    timeoutMs: 10_000,
});

const traffic = await api.trafik.getTrafikIndeksi();
const parks = await api.ispark.getParklar();
const geojson = toGeoJSON(parks);
const catalog = await api.ckan.searchPackages("iski", { rows: 5 });
const health = await checkApiHealth(api);
```

### CLI & MCP

```bash
npm install
npm run build

node dist/cli/index.js search iski --limit 5
node dist/cli/index.js ispark --district Kadıköy --limit 10
node dist/cli/index.js trafik --format json
node dist/cli/index.js health
```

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

## Development & Site Commands

```bash
make check             # build + typecheck + lint + test
npm run test:coverage  # Offline unit tests with V8 coverage
npm run test:live      # Live IBB API integration tests (LIVE_API_TESTS=1)
npm run site:build     # Regenerate site/ for GitHub Pages
npm run site:serve     # Serve site/ locally on http://localhost:8080
```

## Contributing & Security

See [CONTRIBUTING.md](CONTRIBUTING.md) for commit and PR guidelines, and [SECURITY.md](SECURITY.md) for vulnerability reporting.

## License

[Apache-2.0](LICENSE). Independent open-source project not officially affiliated with Istanbul Metropolitan Municipality.
