<p align="center">
  <a href="https://atacanymc.com.tr/istanbul-open-data-js/">
    <img src="site/assets/og.png" alt="istanbul-open-data-js: Istanbul's open data in one TypeScript package" width="860" />
  </a>
</p>

# istanbul-open-data-js

[![npm](https://img.shields.io/npm/v/istanbul-open-data-js)](https://www.npmjs.com/package/istanbul-open-data-js)
[![CI](https://github.com/AtaCanYmc/istanbul-open-data-js/actions/workflows/ci.yml/badge.svg)](https://github.com/AtaCanYmc/istanbul-open-data-js/actions/workflows/ci.yml)
[![License](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](LICENSE)

TypeScript client, terminal tool, and MCP server for the Istanbul Metropolitan Municipality (IBB) Open Data Portal and live city services. Query parking availability, metro timetables, bus positions, traffic density, and air quality from one package. No API key required.

[Website](https://atacanymc.com.tr/istanbul-open-data-js/) | [Documentation (Turkish)](https://atacanymc.com.tr/istanbul-open-data-js/docs/) | [Türkçe](README.md)

## Installation

```bash
npm install istanbul-open-data-js
```

Requires Node.js 22.12 or later. The package is ESM-only and includes type definitions.

## Usage

### Library

```typescript
import { IstanbulAPI, toGeoJSON } from "istanbul-open-data-js";

const api = new IstanbulAPI({ cache: true, retry: true, timeoutMs: 10_000 });

// Live traffic density
const traffic = await api.trafik.getTrafikIndeksi();
console.log(`Istanbul ${traffic.TI}%`);

// Parking lots with free spaces, as GeoJSON for a map
const lots = await api.ispark.getParklar();
const map = toGeoJSON(lots.filter((lot) => lot.emptyCapacity > 0));
console.log(`${map.features.length} lots have space`);

// Buses currently on line 500T
const buses = await api.iett.getHatOtobusKonumlari("500T");
console.log(`${buses.length} buses running`);
```

Method names are Turkish and response fields keep their upstream IBB names.

### CLI

```bash
npx -y -p istanbul-open-data-js istanbul-cli ispark --district Kadıköy --limit 4
```

```text
┌──────┬──────────────────────────────────┬─────────┬─────┬──────────┬──────┐
│ id   │ ad                               │ ilce    │ bos │ kapasite │ acik │
├──────┼──────────────────────────────────┼─────────┼─────┼──────────┼──────┤
│ 1455 │ Bostancı Açık                    │ KADIKÖY │ 323 │ 394      │ Evet │
│ 1456 │ Bostancı Sahil-Cep Açık Otoparkı │ KADIKÖY │ 153 │ 192      │ Evet │
│ 1503 │ Cadde Bostan Açık Otoparkı       │ KADIKÖY │ 9   │ 66       │ Evet │
│ 2030 │ Dalyan Açık Otoparkı             │ KADIKÖY │ 0   │ 92       │ Evet │
└──────┴──────────────────────────────────┴─────────┴─────┴──────────┴──────┘
```

Other commands: `search`, `inspect`, `datastore`, `stats`, `trafik`, `health`, `completion`. Output formats: `table`, `json`, `csv`, `ndjson`.

### MCP server

Add this to the configuration of Claude Desktop, Cursor, or another MCP client:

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

> [!NOTE]
> In 0.3.0 and earlier, the installed `istanbul-cli` and `istanbul-mcp` commands exit without output. On those versions, run `node node_modules/istanbul-open-data-js/dist/cli/index.js` or `dist/mcp/index.js` directly.

## Services

| Namespace | Coverage | Protocol | Methods |
| :--- | :--- | :--- | ---: |
| `api.ckan` | Dataset catalog and Datastore tables | CKAN v3 | 14 |
| `api.metro` | Lines, stations, timetables, service status, faulty equipment | REST | 20 |
| `api.iett` | Bus positions, stops, planned departures, announcements | SOAP 1.1 | 10 |
| `api.ispark` | Parking capacity, tariffs, ISBIKE stations | REST | 3 |
| `api.trafik` | Density index, its history, signalized junctions | REST | 3 |
| `api.havaKalitesi` | Monitoring stations and AQI readings | REST | 2 |

The [endpoint reference](docs/ENDPOINTS.md) lists every signature and upstream address.

## Architecture

All three interfaces share one client. Cache, retry, timeout, and validation options work the same way across protocols.

```mermaid
flowchart LR
    App["Your app"] --> API["IstanbulAPI"]
    MCP["istanbul-mcp"] --> API
    CLI["istanbul-cli"] --> Client["IstanbulClient"]
    API --> Client
    Client --> Core["Cache, retry, timeout, validation"]
    Core --> Live["api.ibb.gov.tr: REST and SOAP 1.1"]
    Core --> CKAN["data.ibb.gov.tr: CKAN v3"]
```

In browsers, `api.ckan` works over JSONP. `api.ibb.gov.tr` sends no CORS headers, so call the other services from a server.

## Documentation

The guides are written in Turkish. Code samples are language-neutral.

| Document | Contents |
| :--- | :--- |
| [Getting started](docs/index.md) | Installation, first request, choosing an interface |
| [Code examples](docs/EXAMPLES.md) | GeoJSON, SOAP, Datastore, pagination, CSV streaming, mock tests |
| [Configuration](docs/CONFIGURATION.md) | Client options, cache, retry, error classes |
| [CLI](docs/CLI.md) and [MCP](docs/MCP.md) | Commands, tools, limits |
| [Troubleshooting](docs/TROUBLESHOOTING.md) | Known issues and fixes |
| [Roadmap](ROADMAP.md) and [changelog](CHANGELOG.md) | Planned and published releases |

## Development

```bash
git clone https://github.com/AtaCanYmc/istanbul-open-data-js.git
cd istanbul-open-data-js
npm install
make check         # build, typecheck, lint, and offline tests
npm run test:live  # tests against live IBB services
```

See [CONTRIBUTING.md](CONTRIBUTING.md) for contribution rules, [SECURITY.md](SECURITY.md) for vulnerability reports, and [tests/README.md](tests/README.md) for the test layout.

## License

[Apache-2.0](LICENSE). Independent project, not affiliated with Istanbul Metropolitan Municipality. Data is subject to the [IBB Open Data License](https://data.ibb.gov.tr/license).
