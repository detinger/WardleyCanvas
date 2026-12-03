# Wardley Canvas

Wardley Canvas is a local-first workspace for learning, editing, analyzing, and comparing Wardley Maps. It keeps the map as the primary artifact while making assumptions, evidence, uncertainty, scenarios, and decisions explicit.

## What it includes

- React Flow visual editor with normalized coordinates, pan/zoom/fit, multi-select and lasso, drag-to-connect dependencies, keyboard editing, and undo/redo.
- Collapsible, resizable side panes (as in SEM Lab): outline and drag-and-drop palette on the left, inspector on the right; their state is remembered per browser.
- Synchronized visual, source, and split editing for the supported OnlineWardleyMaps syntax.
- Draft recovery, immutable committed versions, migration of legacy browser data, and full local-data backup/deletion controls.
- Native JSON and OWM import/export, plus SVG, PNG, and printable PDF export with diagnostics and loss reporting.
- Structural validation and non-blocking modeling guidance.
- Eight foundation modules plus six progressive IT case studies, with guided challenges, an independent capstone, hints, rubrics, and durable progress.
- Evidence-backed climate, doctrine, and gameplay assessments without composite strategy scores.
- Immutable scenario baselines, delta comparison, inspectable findings, decision records, and decision-packet export.
- Light, dark, and system themes with responsive layouts down to 375 CSS px in the automated matrix.

All user maps and learning progress stay in the current browser’s `localStorage`. There is no account, server sync, collaboration, or product telemetry in version 1. Export a backup before clearing browser data.

## Routes

| Route | Purpose |
| --- | --- |
| `/` | Overview, recent maps, and learning progress |
| `/maps` | Map collection, templates, create, and import |
| `/maps/:mapId` | Primary editor and analysis inspector |
| `/maps/:mapId/history` | Immutable version history and restore-as-new-version |
| `/maps/:mapId/scenarios` | Scenario collection for a map |
| `/maps/:mapId/scenarios/:scenarioId` | Scenario editing, comparison, consequences, and decisions |
| `/learn` | Learning path |
| `/learn/:moduleId` | Lesson and challenge workspace |
| `/learn/challenges` | Challenge index |
| `/reference` | Notation, climate, doctrine, gameplay, sources, and licence |
| `/scenarios` | Scenario index |
| `/settings` | Theme, accessibility notes, and local-data controls |
| `/help` | Editor and keyboard help |

## Development

Requirements: Node.js 22 or newer (`.nvmrc` pins 26) and npm. The repository is an npm-workspaces monorepo:

| Workspace | Contents |
| --- | --- |
| `apps/web` (`@wardley-canvas/web`) | Vite + React 19 single-page app: routes, editor, panes, learning, export |
| `packages/core` (`@wardley-canvas/core`) | Framework-free TypeScript: map domain, validation, migration, OWM parser, analysis catalogs, scenario delta engine, shared test fixtures |

```sh
npm ci
npm run dev
```

The development server listens on <http://localhost:9002>.

Checks (each runs in every workspace):

```sh
npm run typecheck
npm run lint
npm run format:check
npm test
npm run build
npm run check            # typecheck + lint + test + build
```

Browser tests live in `apps/web/e2e` (install browsers once with `npx playwright install`):

```sh
npm run e2e --workspace @wardley-canvas/web
npm run test:performance --workspace @wardley-canvas/web
npm run test:visual --workspace @wardley-canvas/web
```

Playwright builds the app and serves it with `vite preview` on port 9003, so it can run alongside `npm run dev`.

## Deployment

Wardley Canvas is a static site: no server, environment variables, database or external API. `netlify.toml` builds `apps/web` and publishes `apps/web/dist`, with an SPA fallback so deep links such as `/maps/<id>` reload correctly. Any static host works if it rewrites unknown paths to `index.html`.

```sh
npm ci
npm run check
# output: apps/web/dist
```

The application is browser-local. Each browser profile keeps its own maps and learning progress in `localStorage`; deployments do not provide accounts, synchronization, or server-side persistence.

## Architecture

- Vite, React 19, React Router 7 and TypeScript (strict), with the same tooling as SEM Lab (ESLint flat config, Prettier, Vitest, Playwright)
- React Flow (`@xyflow/react`) canvas over the map plane used by export (x = evolution × 1000, y = (1 − visibility) × 600); deterministic SVG/PNG/PDF export is independent of the canvas
- Pure domain commands, validation, parsers, scenario rules, and analysis summaries
- Browser-local persistence with sequential legacy migration and recoverable backups
- Vitest for domain/integration tests and a Chromium/WebKit/Firefox Playwright + axe-core release matrix

The implementation contract is [PLAN.md](PLAN.md). Release evidence and decisions live in `docs/`, including the [accessibility audit](docs/accessibility-audit.md), [browser support statement](docs/browser-support.md), [performance report](docs/performance-report.md), [visual-regression matrix](docs/visual-regression.md), [content/licence review](docs/content-license-review.md), [collaboration ADR](docs/adr/0001-collaboration-readiness.md), and [telemetry ADR](docs/adr/0002-privacy-safe-telemetry.md).

## Attribution and licences

Wardley reference and learning content is adapted and rewritten from Wardley Maps by Simon Wardley under CC BY-SA 4.0. The application is not affiliated with or endorsed by Simon Wardley. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for content attribution and direct dependency licences.
