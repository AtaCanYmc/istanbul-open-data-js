# istanbul-open-data-js

[Türkçe README](README.md)

TypeScript/JavaScript library, CLI, and MCP server for Istanbul Metropolitan Municipality (IBB) Open Data Portal (`data.ibb.gov.tr`) and live municipal services (`api.ibb.gov.tr`).

## Features

- **IBB CKAN v3 Portal (`api.ckan`):** Search across 597+ municipal datasets, inspect packages, query Datastore resources, and compose queries with `CKANQueryBuilder`.
- **ISPARK (`api.ispark`):** Live parking lot list, empty capacity counts, and parking lot details.
- **Metro Istanbul (`api.metro`):** Rail lines and station metadata.
- **IETT (`api.iett`):** Stops, bus lines, real-time fleet locations, scheduled timetables, and announcements via dependency-free SOAP 1.1 transport.
- **Air Quality (`api.havaKalitesi`):** Monitoring stations and time-range AQI/pollutant readings.
- **TKM Traffic (`api.trafik`):** Real-time traffic density index for Istanbul, Anatolian side, and European side.
- **Reliability and Observability:** `MemoryCache`, exponential backoff retry with `Retry-After` support, `AbortSignal` and per-request timeouts, runtime schema validation, structured logger and lifecycle interceptors, health and schema drift checks (`checkApiHealth`), pagination/streaming helpers (`paginateDatastore`, `streamCSVRows`), and deterministic mock client (`createMockClient`).
- **GeoJSON, CLI, and MCP:** RFC 7946 GeoJSON conversion (`toGeoJSON`), `istanbul-cli`, and `istanbul-mcp`.

## Installation

Requirement: Node.js >= 22.12.0.

```bash
npm install
npm run build
```

## Quick Start

```ts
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

## Documentation

- [Endpoint Reference](docs/ENDPOINTS.md)
- [CLI Guide](docs/CLI.md)
- [MCP Server Guide](docs/MCP.md)
- [Code Examples](docs/EXAMPLES.md)
- [Testing Guide](tests/README.md)
- [Contributing Guide](CONTRIBUTING.md)
- [Security Policy](SECURITY.md)
- [Roadmap](ROADMAP.md)
- [Changelog](CHANGELOG.md)

## Development Commands

```bash
make check             # build + typecheck + lint + test
npm run test:coverage  # Offline unit tests with coverage
npm run test:live      # Live IBB API integration tests (LIVE_API_TESTS=1)
```

## License

[Apache-2.0](LICENSE)
