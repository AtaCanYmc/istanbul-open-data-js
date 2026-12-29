# AGENTS.md

## What this repo is

- `istanbul-open-data-js` v0.3.0<!-- x-release-please-version -->: single-package TypeScript ESM library + CLI + MCP server wrapping Istanbul Metropolitan Municipality (IBB) open-data APIs (`api.ibb.gov.tr` and `data.ibb.gov.tr`).
- `package.json` uses `"type": "module"` and requires Node >= 22.12.0. Published package ships only `dist/`. `dist/` is gitignored; run `npm run build` after TypeScript changes before exercising `dist/`, CLI, or MCP.
- Three entrypoints:
  - Library `IstanbulAPI` from `src/index.ts` (`dist/index.js`).
  - CLI `istanbul-cli` from `src/cli/index.ts` (`dist/cli/index.js`).
  - MCP stdio server `istanbul-mcp` from `src/mcp/index.ts` (`dist/mcp/index.js`).

## Commands (repo root)

- Install: `npm install` or `npm ci`.
- Build: `npm run build` (`tsc`, strict, emits `.js` + `.d.ts` to `dist/`).
- Typecheck: `npm run typecheck` (`tsc --noEmit`).
- Lint/format: `npm run lint`, `npm run lint:fix`, `npm run format`. ESLint 8 + `@typescript-eslint/recommended` + `prettier/prettier: error`.
- Unit tests (offline): `npm test`; coverage: `npm run test:coverage`.
- Live API tests (real IBB hosts): `npm run test:live` (`LIVE_API_TESTS=1 vitest run tests/integration/`).
- Docs: `pip install -r requirements-docs.txt`, then `npm run docs:build` (strict MkDocs build of `docs/` into gitignored `site/docs/`) and `npm run site:serve`.
- Full local gate: `make check` (`build typecheck lint test`).

## Architecture

- `src/index.ts` `IstanbulAPI`: constructs a private `IstanbulClient` and exposes 6 readonly endpoint namespaces (`ckan`, `ispark`, `metro`, `iett`, `havaKalitesi`, `trafik`).
- `src/client.ts` `IstanbulClient`: `get`, `post`, `postSOAP`, `getCKAN`, `getCKANDump`, `getCSV`, `fetchRaw`. Defaults: `baseUrl = https://api.ibb.gov.tr/`, `ckanBaseUrl = https://data.ibb.gov.tr/api/3/action/`, `ckanDumpBaseUrl = https://data.ibb.gov.tr/datastore/dump/`.
- `src/common/`: `cache/memoryCache`, `errors/index`, `monitoring/healthCheck`, `retry/retryMiddleware`, `testing/mockClient`, `transport/{jsonp,soap}`, `utils/{csv,geojson,pagination,streaming,validation}`.
- Adding a new endpoint module:
  1. Create `src/endpoints/<name>.ts` exporting `export function <name>(client: IstanbulClient) { return { ... }; }` and its interfaces.
  2. Wire it into `IstanbulAPI` in `src/index.ts` and re-export its types.
  3. Add unit tests under `tests/` and update `docs/ENDPOINTS.md` and the method list in `site/index.html`.
  4. MCP `getEndpoints()` discovers methods dynamically without a manual registry.

## Code style and conventions

- ESM, `target: ES2020`, `strict: true`, relative TS imports must use `.js` extensions.
- Prettier: 4-space indent, double quotes, semicolons, trailing commas, `printWidth: 120`.
- Project language is Turkish for JSDoc, error strings, CLI messages, and test descriptions. Upstream IBB field names (`parkID`, `TI`, `TI_An`, `TI_Av`, `SDURAKKODU`, `Location`, etc.) must not be renamed.
- `site/index.html`, `site/styles.css`, and `site/app.js` are hand-written landing page sources, not generated. `site/{CLI,ENDPOINTS,EXAMPLES,MCP}.html` only redirect old URLs. Method lists in `site/index.html` and `docs/ENDPOINTS.md` must match `IstanbulAPI`; `tests/docs.test.ts` enforces this.
- Docs style: declarative sentences, no hyperbolic marketing adjectives, no em-dash in `README.md`, keep all relative Markdown links valid.
