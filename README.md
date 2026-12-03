# Wardley Canvas

Wardley Canvas is a browser app for drawing, analysing and learning Wardley Maps. Everything runs in the browser and stays there. You don't need an account, there is no server, and your maps never leave the machine.

It has three parts:

- **Maps editor**: a canvas for building maps by drag and drop, by keyboard, or by typing the map as text.
- **Learning path**: eight short modules and six case studies built on real IT events, each with a hands-on challenge checked against the map you build.
- **Reference**: the notation, the evolution stages, and the climate, doctrine and gameplay catalogs, each illustrated with a small example map.

## Using the app

### Navigation

The sidebar has three sections:

| Section       | Item          | What it does                                                                 |
| ------------- | ------------- | ---------------------------------------------------------------------------- |
| (top)         | Home          | Main links, recent maps, rename and delete maps, clear all maps              |
| **Learn**     | Learning path | Module and case-study cards with progress; each has a lesson and a challenge |
| **Learn**     | Reference     | Notation, evolution stages, climate patterns, doctrine and gameplay          |
| **Workspace** | Maps editor   | Opens the canvas straight away (see below)                                   |

At the bottom of the sidebar, one icon button switches the theme (system → light → dark) and another collapses the sidebar. Both settings are remembered.

### Home

- **Main links**: New map, Maps editor (continue the last map), Learning path and Reference.
- **Recent maps**: every map, newest first, each with a thumbnail of the map itself. Click the thumbnail to open a map, click its name to rename it (Enter saves, Escape cancels), or delete it with the bin icon.
- **Clear projects…** deletes all maps after a confirmation. Learning progress and preferences are kept.

### Maps editor

**Maps editor** always opens the canvas directly. It shows the most recently edited map, or a new blank map if there are none.

The editor is laid out in three columns:

- **Left pane: palette and outline.**
  - **Add to map**: a palette of constructs — Anchor, Component, Market, Ecosystem, Build, Buy, Outsource, Inertia, Pipeline, Submap and Note — each shown with the mark it places. Drag one onto the canvas, or click it to add at a default position. Build/Buy/Outsource and Inertia are components with a sourcing shade or barrier bar; dropping a Pipeline adds a component with a pipeline box.
  - **Outline**: every element and its dependencies, synchronised with the selection, so the map can be read and navigated without the canvas.
  - When the pane is collapsed, the palette icons stay on its rail and can still be dragged or clicked; hovering an icon says what the construct is. On screens narrower than 820px the rail hides them.
- **Canvas** (React Flow): the value chain (visibility, top to bottom) against evolution (Genesis → Custom-built → Product → Commodity, left to right).
  - Pan, zoom and fit.
  - Click, Shift-click and lasso to select; drag elements to move them.
  - Drag from the dot under an element to the element it depends on to create a dependency. Dependencies are plain lines — direction is read from position, the Wardley convention — while flows and evolution movements carry arrows.
  - Double-click a label to rename it inline (Enter saves, Shift+Enter adds a line, Escape cancels). Drag a label to move it; Alt+double-click resets its position.
  - A pipeline box can be dragged to move it or resized by its edges; moving its parent component carries the box along.
- **Right pane: inspector.**
  - Tabs: **Details**, **Connections**, **Evolution**, **Evidence**, **Analysis** (Summary, Climate, Doctrine, Gameplay) and **Validation**.
  - With nothing selected, it shows the map's details: title, purpose and notes.

Both side panes collapse to a rail and can be resized by dragging their inner edge or with the arrow keys. Their open/closed state and widths are remembered.

**Toolbar**, left to right:

- the map title (click to rename) and the save indicator
- the Select and Pan tools
- Delete
- zoom in, zoom out and fit
- **Visual / Split / Source** editing modes
- Import and Export
- Undo and Redo

**Saving is automatic.** Every change is stored in the browser as you make it. There is no save button and no separate version history; undo and redo cover the current session.

**Text editing.** Source and Split modes edit the map as [OnlineWardleyMaps](https://docs.onlinewardleymaps.com/docs/dsl-reference/) (OWM) text, kept in sync with the canvas.

- Supported: `title`, `anchor`, `component`, `market`, `ecosystem`, `submap`, dependencies (`A->B`, with optional `; label`), flows, `evolve`, `inertia`, sourcing (`build` / `buy` / `outsource`), `note`, numbered annotations and `pipeline`.
- `style` and `size` are accepted and ignored.
- An invalid line is reported with its line number and never wipes the rendered map.

**Import and export.**

| Format                           | Import | Export | Notes                                                     |
| -------------------------------- | :----: | :----: | --------------------------------------------------------- |
| JSON (native)                    |   ✓    |   ✓    | Lossless: elements, notes, analysis and evidence          |
| OWM text (`.owm`, `.txt`, paste) |   ✓    |   ✓    | Export shows a loss report for anything OWM can't express |
| SVG                              |        |   ✓    | Deterministic vector rendering, independent of the canvas |
| PNG                              |        |   ✓    | Rasterised from the SVG                                   |
| PDF                              |        |   ✓    | Printable page                                            |

JSON is the only lossless format, so it is also the way to back up maps or move them to another browser.

**Analysis.** Climate patterns, doctrine principles and gameplay moves can be assessed against the map, with a rationale and linked evidence for each. There are deliberately no composite "strategy scores".

- Gameplay moves also carry signals, risks and stop conditions.
- Some gameplay moves come with ethical cautions, and those are always shown.

**Validation.** Structural problems, such as a dependency on a missing element, are errors. Modelling advice is shown as non-blocking guidance.

#### Keyboard shortcuts

Press `?` in the editor to see this list.

| Keys                                       | Action                                                                   |
| ------------------------------------------ | ------------------------------------------------------------------------ |
| `A` / `C`                                  | Add an anchor / a component and select it                                |
| `S` / `H`                                  | Select tool / pan tool                                                   |
| `Enter` or `Space`                         | Select the focused element (in the dependency tool: pick an endpoint)    |
| `Shift` + `Enter`                          | Add the focused element to the selection                                 |
| Arrow keys                                 | Nudge the selection (`Shift` for larger steps)                           |
| `⌘/Ctrl` + `D`                             | Duplicate the selection                                                  |
| `Delete` / `Backspace`                     | Delete the selection (asks first if other parts of the map depend on it) |
| `⌘/Ctrl` + `Z`                             | Undo                                                                     |
| `⌘/Ctrl` + `Shift` + `Z` or `⌘/Ctrl` + `Y` | Redo                                                                     |
| `F`                                        | Fit the map to the view                                                  |
| `=` / `-`                                  | Zoom in / out                                                            |
| `Escape`                                   | Clear the selection and return to the select tool                        |

### Learning path

`/learn` shows every module and case study as a card, three to a row on a wide screen. Each card has its example map, its progress and a Start or Continue button.

**Foundation modules:**

1. Purpose, users and needs
2. Components and value chains
3. Visibility and evolution
4. Reading a complete map
5. Climate and inertia
6. Doctrine and operating context
7. Gameplay hypotheses
8. Scenario comparison and decisions

**IT case studies**, each built on a real, publicly documented event and listing its sources:

| #   | Case                                      | What happened                                                            | Mapping skill                         | Guidance    |
| --- | ----------------------------------------- | ------------------------------------------------------------------------ | ------------------------------------- | ----------- |
| 1   | When the status page went down too        | AWS S3 outage, February 2017: the status dashboard depended on S3 itself | Value chain, hidden dependencies      | Guided      |
| 2   | Netflix leaves the data centre            | 2008–2016: rents commodity compute but builds its own CDN (Open Connect) | Evolution, build vs buy               | Guided      |
| 3   | The container orchestration wars          | 2014–2018: from Google's Borg to managed Kubernetes                      | Movement and its signals              | Supported   |
| 4   | COBOL and the 2020 unemployment surge     | Spring 2020: decades-old state benefit systems meet record claims        | Inertia, climatic patterns            | Supported   |
| 5   | AI coding assistants                      | 2021–2024: code completion goes from novelty to commodity                | Evidence, climate, doctrine, gameplay | Supported   |
| 6   | Capstone: the day 8.5 million PCs stopped | CrowdStrike outage, July 2024, seen from an airline                      | Everything, independently             | Independent |

In the content metadata the case studies are marked `draft` until someone checks their facts against the cited sources (see [Content review](#content-review)); nothing about this is shown in the app.

Each module page has a one-row header (back link, sequence, title, Learn and Challenge tabs) and two tabs:

- **Learn**: a short lesson with an annotated example map.
- **Challenge**: the full-size practice editor, with the challenge in its own right-hand pane that can be collapsed and resized.
  - The pane holds the objective, numbered steps, progressive hints and a reflection, with **Check my map**, which tests the map's structure and explains each result.
  - The pane's footer links to the previous and next modules.
  - Practice maps and progress are kept per module; **Start over** resets the practice map.
  - After a challenge is passed, one possible answer is shown, with a note that other answers can be equally valid.

### Reference

`/reference` is a visual guide. An "On this page" panel stays beside the content and highlights the section being read; on narrow screens it becomes a row of pills at the top. The sections are:

- an annotated anatomy of a map
- a notation card for each element type, with its sketch
- the four evolution stages
- the climate patterns, doctrine principles and gameplay moves, each card with a small example map and expandable detail
- sources and licence

## Where data is stored

Everything is stored in the browser's `localStorage`, separately for each browser profile. Clearing the browser's site data deletes all maps, so export the maps you want to keep as JSON before doing that.

| Key                                                                                             | Contents                                 |
| ----------------------------------------------------------------------------------------------- | ---------------------------------------- |
| `wardleyStudio.maps`                                                                            | Every map                                |
| `wardleyStudio.learningProgress`                                                                | Completed modules and challenge progress |
| `wardleyStudio.practiceMaps`                                                                    | The practice map of each challenge       |
| `wardleyStudio.theme`, `.sidebarExpanded`, `.editorPanels`, `.practicePanels`, `.challengePane` | Preferences                              |

## Development

Requirements: Node.js 22 or newer (`.nvmrc` pins 26) and npm.

```sh
npm ci
npm run dev        # http://localhost:9002
```

The repository is an npm-workspaces monorepo:

| Workspace                                | Contents                                                                                                                                                                          |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/web` (`@wardley-canvas/web`)       | Vite + React 19 single-page app: routes, editor, panes, learning, reference, export                                                                                               |
| `packages/core` (`@wardley-canvas/core`) | Framework-free TypeScript: map domain model and commands, validation, schema versioning, OWM parser and serializer, import, analysis catalogs and summaries, shared test fixtures |

Scripts, run from the root (each runs in every workspace):

```sh
npm run typecheck
npm run lint            # ESLint, zero warnings allowed
npm run format          # Prettier (format:check to verify)
npm test                # Vitest unit tests
npm run build           # apps/web/dist
npm run check           # typecheck + lint + test + build
```

The unit tests cover the parts that can quietly damage maps: the OWM parser and serializer, import, validation, editing commands, storage, export and the learning content. The content tests check every module: its example maps parse, its starter map doesn't already pass the challenge, and its sample answer passes every check.

### Project layout

```text
apps/web/src/
  app/                  router (lazy-loaded pages), error boundary, stale-chunk recovery
  pages/                Home, OpenEditor (/editor), MapEditor, Learn, LearnModule, Reference, NotFound
  components/
    shell/              app shell and navigation sidebar
    editor/             editor layout, toolbar, inspector, source editor, import/export dialogs
    learning/           challenge runner and challenge pane
    map/                static map preview (thumbnails, illustrations), rename field
    ui/                 toasts
  features/
    editor/canvas/      React Flow canvas: nodes, edges, palette drag-and-drop
    editor/panes/       outline/palette and inspector panes, resize handle, pane state
    reference/          reference illustrations and the "On this page" navigation
  hooks/                map editor state (undo/redo), storage, theme, toasts
  learning/             module and case-study content, challenge validators, progress, practice maps
  renderer/             SVG/PNG/PDF export
  styles/               design tokens, fonts and global styles
packages/core/src/
  domain/               types, commands, editing, validation, schema versioning
  parser/               OWM parser/serializer, import
  analysis/             climate/doctrine/gameplay catalogs, summaries
```

### Routes

| Route              | Page                                         |
| ------------------ | -------------------------------------------- |
| `/`                | Home                                         |
| `/editor`          | Opens the most recent map, or creates one    |
| `/maps/:mapId`     | The editor (`/maps/new` creates a map)       |
| `/learn`           | Learning path                                |
| `/learn/:moduleId` | A module or case study: lesson and challenge |
| `/reference`       | Reference                                    |

Any other path shows a Not found page.

### Architecture notes

- **The map is the source of truth.**
  - Elements use normalized coordinates: evolution 0–1 and visibility 0–1.
  - The canvas and the exporters both project onto the same plane: x = evolution × 1000, y = (1 − visibility) × 600.
  - SVG, PNG and PDF exports are rendered from the map rather than from the canvas, so they are deterministic.
- **Editing goes through pure commands** in `@wardley-canvas/core`. The editor reducer keeps an undo/redo stack of those commands, and the map is saved whenever it changes (not during a drag).
- **The React Flow nodes are derived from the map on every change.** The measured sizes of existing nodes are carried over, and the frame has an explicit size. Without that, WebKit drops the re-measurement during a drag and the axes and edges disappear.
- **Every map carries a `schemaVersion`**, and every stored or imported map is read through `upgradeMap`, so a future schema change has one place to migrate older maps.
- **Tooling**: TypeScript (strict), ESLint flat config (typescript-eslint type-checked, react-hooks, jsx-a11y), Prettier (100 columns, single quotes) and Vitest.

## Deployment

Wardley Canvas is a static site: it needs no server, environment variables, database or external API.

- `netlify.toml` builds `apps/web` and publishes `apps/web/dist`. It also sets security headers and long-lived caching for hashed assets, and has an SPA fallback so deep links such as `/maps/<id>` reload correctly.
- Any other static host works if it rewrites unknown paths to `index.html`.

```sh
npm ci
npm run check
# output: apps/web/dist
```

## Content review

[docs/content-license-review.md](docs/content-license-review.md) records how the reference and learning content is sourced, licensed and reviewed.

To mark the case studies as reviewed after checking them, edit `caseMeta` in `apps/web/src/learning/content/case-studies.ts`: set `reviewStatus` to `'reviewed'` and `reviewer` to the reviewer's name.

## Attribution and licences

The Wardley reference and learning content is adapted and rewritten from _Wardley Maps_ by Simon Wardley, licensed CC BY-SA 4.0. This application is not affiliated with or endorsed by Simon Wardley. The case studies summarise public sources in their own words and cite them on each module page.

See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for content attribution and dependency licences.
