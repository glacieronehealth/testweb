# AGENTS.md — Fraenk

Guidance for AI agents (and humans) working in this repository. Read this first.

## What this project is

**Fraenk** is a browser-based editor (CMS) for **static websites**.

- **Content lives in JSON files.** All page content (text blocks, later: images, lists, tables, …) is data, never hardcoded in components.
- **React renders the content.** Vite builds the static site; the React app loads the JSON and renders it in the browser.
- **Editor and site are the same codebase.** In dev mode the components show editing controls; in production they render as a plain static site with no server-side runtime — a deliberately small attack surface.

Fraenk was started because off-the-shelf solutions (Tina CMS, 11ty, Sveltia) turned out to be too tightly coupled to cloud offerings.

**The project is in an early phase.** Several required features (multi-page/routing/menus, more node types, adding/moving nodes) are planned but not yet implemented. See [Known gaps](#known-gaps--planned-work).

## Repository layout

```
/work
├── AGENTS.md            ← this file
├── server.js            ← content-editing server (plain Node, no deps) — see below
├── assetStore.js        ← asset library scan used by server.js (tests: `node --test assetStore.test.js`, run in the container)
├── run.sh               ← provides a shell in a node:24 container to run the project (all but production mode)
├── Dockerfile           ← Dockerfile for the node:24 container
│
└── fraenk-app/          ← the Vite + React + TypeScript app (yarn)
    ├── public/
    │   ├── fraenk.json     ← the content file (single site, single page for now)
    │   └── app-mode.json   ← render mode: "production" | "dev" (raw JSON string)
    └── src/
        ├── components/    ← one component per node type, shared NodeFrame/NodeControls, nodeRegistry, page frame (Header/Footer)
        ├── interfaces/    ← shared contracts (TreeNode, NodeComponentProps, NodeActions, ContentPersistence, EditorAdapter)
        ├── hooks/         ← shared React hooks (useNodeActions)
        ├── tree/          ← pure tree logic (treeOperations, panelLayout, createNode) + unit tests
        └── stores/        ← MobX state (RootStore → ContentStore, EditorStore, ModeStore, FormattingStore; useStores() in StoreContext.ts)
```

## Commands (yarn)

App commands run from `fraenk-app/`. **All `yarn`/`node` invocations must run inside the Docker container** (supply-chain safety — see [Docker & security](#docker--security-policy)).

| Command | Effect |
|---|---|
| `yarn dev` | Vite dev server (HMR), default port 5173. `predev` writes `public/app-mode.json` = `$APP_MODE`, default `production`. |
| `yarn build` | `tsc -b && vite build` → `dist/`. `prebuild` always writes `app-mode.json` = `"production"`. |
| `yarn lint` | ESLint. |
| `yarn test` | Vitest unit tests (`src/**/*.test.ts`, node environment, pure logic only). |
| `yarn preview` | Serves the built `dist/` locally. |
| `node server.js` | Content-editing server, port 8080. **Run from the repo root** (`server.js` resolves `./fraenk-app/dist` and `./uploads` relative to the CWD). |

The build **generates** all static assets (HTML/JS/CSS). The JSON content files in `public/` are user-authored data, not build output — Vite merely copies them into `dist/`.

## The three modes

| Mode | Meaning | How to start |
|---|---|---|
| **component development** | Develop/debug React components | `yarn dev` — optionally `APP_MODE=dev yarn dev` to also see the editing controls; unset/`production` shows the static layout. |
| **dev** (content editing) | Use the running site to edit the JSON content | `yarn build`, then `node server.js` (server forces the mode to `dev`). |
| **production** | React purely renders the static content, no editing UI | `yarn build`, serve `dist/` with any plain web server (GitHub Pages is a target; any other webserver works). |

The mode is read from `app-mode.json` by `ModeStore` at startup: `"dev"` shows the editing controls, `"production"` renders without them. End users never edit this file manually — it is set by the build scripts (`APP_MODE`) or overridden by `server.js`.

## Architecture

### Data model
- Content is a tree of `TreeNode`s (`src/interfaces/TreeNode.ts`): `{ id, type, props?, children? }`.
- `type` is one of `NODE_TYPES` (`'section' | 'text' | 'image' | 'panel' | 'list' | 'cell'`). `list` has no component yet.
- The root is a `section` container `TreeNode` (`public/fraenk.json`) whose children are the page body. Only container types (`canHaveChildren` in `tree/treeOperations.ts`) may have children; `CHILD_RULES`/`acceptsChild` define which type may go into which (sections, lists and cells accept anything but cells; panels accept only cells). Fixed nodes (`isFixed`: the root and cells) can be neither removed nor moved; outdent climbs to the nearest ancestor that accepts the node, so it skips cells and panels. Multi-page sites, folder structures, routing and menus are planned and will need new interfaces and mechanisms — the content model is **not frozen**.
- **Panel**: `{ type: 'panel', props: { columns: number[], rows: number } }`. `columns` are relative widths (2–4 integers, each 1–12, e.g. `[1, 4, 1]`); every row repeats them. Children are `cell` nodes in row-major order (`columns.length * rows`), each a container for arbitrary nodes. `tree/panelLayout.ts` validates layouts and `applyPanelLayout` resizes a panel keeping cell positions; cells that no longer fit are merged into the nearest remaining cell, content is never lost.
- `Header`/`Footer` are hardcoded components: the page frame is code, the page body is JSON.

### Rendering
- `components/nodeRegistry.ts` maps node types to components (`componentFor`, `addableTypes`); components are registered in `components/registerNodeTypes.ts` (imported once in `main.tsx`), so containers can render children without circular imports. `NodeRenderer` renders any node through the registry. Adding a node type = implement a component + one `registerNodeType` line (with the label shown in the add picker) + extend `NODE_TYPES`.
- `Container` is the component for `section` and `cell`: it renders its children and, in dev mode, an `AddNode` control (type picker limited by `acceptsChild`; appends to that container; disabled while a node is being edited). `Panel` renders a `PanelGrid` of its cells; its lazy-loaded `PanelEditing` offers ratio presets, a custom ratio field with validation and the row count, with a live preview. Layout changes are applied immediately (`ContentStore.updatePanelLayout`) and saved/cancelled with the edit.
- Node components receive only `{ node }` (`NodeComponentProps`). They render their content inside `NodeFrame`, which handles the mode and the edit controls. Node components **must be wrapped with `observer`**, otherwise they do not re-render when the node's props change (e.g. after save/cancel).

### State (MobX)
- `RootStore` composes single-responsibility stores; components access them through `useStores()` (`stores/StoreContext.ts`) and are wrapped with `observer`.
- `ContentStore` — owns the content tree and **all** mutations (`updateNodeProps`, `addNodeAndSave`, `removeNodeAndSave`, `moveAndSave(id, 'up' | 'down' | 'indent' | 'outdent')`, plus `canMove`). Structural changes run through `mutateAndSave`: persisted immediately, rolled back on failure. The tree algorithms themselves are pure functions in `tree/treeOperations.ts`; new nodes come from `tree/createNode.ts`.
- MobX pitfall: with observable trees, never use the value of `x ??= {}` — re-read `x` after assigning (the expression yields the raw object, not the observable).
- `EditorStore` — UI state: which node is selected / in edit mode (exactly one at a time).
- `ModeStore` — the render mode (`production` / `dev`).

### Editing UI
- `NodeFrame` (generic wrapper; `container` marks grouping nodes) + `NodeControls` (move up/down/outdent/indent, edit/save/cancel, delete; edit only if the node has an editor; moves and delete not for fixed nodes; moves are disabled while any node is being edited) are shared by all node components; the edit lifecycle lives in `useNodeActions(node)` (contract: `NodeActions`). A node component passes an optional `editor` element to `NodeFrame`, shown in place of the content while editing.
- The TipTap rich-text editor (`TextEditing.tsx`) is **lazy-loaded** (`React.lazy`) so it is code-split out of the production bundle.

### Assets & images
- Assets live in `<content dir>/uploads/<YYYY>/<MM>/<file>` (identical in `public/` and `dist/`; Vite copies `public/` to `dist/`). Allowed types (allow-list in `assetStore.js`): jpg, jpeg, png, webp, gif, avif, svg (images), mp4, mpeg (video), pdf (document).
- Optional sidecar `<name>.json` per file: `{ filename, title?, alt?, description?, keywords?: string[] }`; `filename` links it to its file. Files without sidecar are still listed. One file per asset keeps parallel edits conflict-free.
- `image` node: `props: { src, alt?, caption? }`, `src` is relative to the base URL (`assetUrl()` in `src/assets/assetLogic.ts`). Production renders a plain `<figure><img loading="lazy">`; `ImageEditing` and `AssetBrowser` are lazy-loaded and dev-only. `AssetUpload` (upload form with sidecar data) is part of the browser. `AssetStore` loads and uploads through the `AssetRepository` contract (`HttpAssetRepository`); filtering is client-side (`assetLogic.ts`).

### Styling & assets
- Global CSS variables in `src/index.css`; per-component SCSS (e.g. `Text.scss`, `Page.scss`) via `sass-embedded`.
- **Responsive / mobile-first is a hard requirement.** Write CSS for narrow screens first and add `min-width` media queries for larger ones. Panels stack their cells in one column below 640px (`$panel-breakpoint` in `Panel.scss`) and use the ratios above that. Every new component must be usable on a phone (no fixed widths, touch-sized controls).
- Icons: import from `src/components/icons.ts` only — that single re-export point keeps the icon library swappable.

## server.js (content-editing server)

Plain Node (`node:http`), zero dependencies, port 8080, run from the repo root:

| Route | Behavior |
|---|---|
| `GET /app-mode.json` | Always returns `"dev"` — serving `dist/` through this server enables the editor. |
| `GET /api/assets` | JSON list of the asset library (see below), scanned from the content directory. |
| `GET /…` | Static files from `fraenk-app/dist/` (path-traversal protected via `safeJoin`). |
| `POST /api/action` | JSON body, ≤ 1 MB. `ping` and `save-item` are implemented: the client (`HttpContentPersistence`) POSTs `{ action, pageId, content }`; the server validates `pageId`, requires the page file to exist, and atomically rewrites `<pageId>.json` in the content directory. |
| `POST /api/upload?name=…&title=…&alt=…&description=…&keywords=a,b` | Raw bytes, ≤ 10 MB → `<content dir>/uploads/YYYY/MM/` (UTC month) plus sidecar `<stem>.json`. Name is sanitised, only allow-listed extensions (no content check; the user is trusted), never overwrites (file or sidecar exists → 409), bad name/type → 400. |

Built-in hardening: request-body size limits, path checks, no-overwrite uploads. The server binds `0.0.0.0` — do not expose it beyond trusted networks.

## Docker & security policy

- **All `yarn`/`node` commands must run inside the Docker container** to mitigate supply-chain attacks and other software-project risks. `run.sh` and `Dockerfile` live at the repo root.
- Production = pure static files → minimal attack surface, hostable anywhere (GitHub Pages is the target, but any webserver works).
- Text content is TipTap HTML rendered via `dangerouslySetInnerHTML`. Trust boundary: the content is author-written. If arbitrary or third-party input can ever reach the JSON files, sanitize before rendering.

## Coding standards

- TypeScript with `verbatimModuleSyntax` + `allowImportingTsExtensions`: **imports use explicit `.ts`/`.tsx` extensions** — keep it that way.
- Follow SOLID:
  - **D**: stores and components depend on the interfaces in `src/interfaces/`, not on each other's internals.
  - **S**: each store has one responsibility; they are composed in `RootStore`, not subclassed.
  - **O/C**: new node types are added without modifying existing components (the registry in `nodeRegistry.ts` is the single controlled extension point).
  - **I**: `NodeComponentProps` / `NodeActions` are the contracts between components and the store world.
- Keep the structure clear: components in `components/`, contracts in `interfaces/`, state in `stores/`.
- Interfaces/types used by a single module (e.g. a component's props) stay in that file and are not exported. Move one to `interfaces/` only when several modules need it or when it is a contract between layers.
- `yarn lint`, `yarn build` and `yarn test` must pass without errors or warnings.
- Logic without UI (tree operations, stores) gets unit tests next to the source (`*.test.ts`).

## Known gaps & planned work

- **Panels**: no moving of nodes between cells other than indent/outdent, no per-row ratios, no content types besides text/section/panel yet (images, video planned). Drag and drop for moving nodes is a possible later addition (the store operations stay the same).
- **Multi-page**: folder structures, routing, menus, per-page content — planned; interfaces and mechanisms are not designed yet.
- **Assets**: selecting and uploading images (≤ 10 MB; larger videos/PDFs must be placed manually) works; sidecar editing afterwards, deleting/renaming and video/document nodes are not implemented yet. SVG must only ever be rendered via `<img>`, never inline.
- **Node type** `list` has no component yet (not offered in the add picker). A newly added text node does not enter edit mode automatically.
- Minor: the root node cannot be deleted (intentional for now); `ModeStore.loadJson` only logs fetch errors and stays in production mode.

## Pointers

- App README: `fraenk-app/README.md`
- Vite config: `fraenk-app/vite.config.ts` (note `ALLOWED_HOSTS` support for container access)
- ESLint config: `fraenk-app/eslint.config.js`

## Things to note
1.  server.js  binds  0.0.0.0  — documented as "don't expose beyond trusted networks".

## To do

- **Asset browser as modal**: choosing an image inside a small panel cell is cramped. Show `AssetBrowser` in a modal that covers the window (e.g. via a portal; focus handling, Escape to close).
- **Styling options** (per node, stored in `props`, mobile-first): backgrounds of sections/containers, panels and text; text colour; vertical text position (top / centre / bottom); panel row height; more to be collected. Needs a design for how props map to CSS (e.g. a shared style editor and CSS variables) without hardcoding in components.
- **Indent action**: no situation found where `indent` is usable; kept for now, re-evaluate whether it makes sense (or under which rules it should apply).
- **Add button not visible**: the '+' (`AddNode`) of the outer container is not visible when the page content is long (it sits below the fold). Make it reachable, e.g. sticky or a visible add position.
- **Sidecar editing**: edit title, alt text, description and keywords of existing assets in the asset browser (sidecar is only written on upload so far).
- **Video node**: render mp4/mpeg assets (kind `video`) in production, with a selector limited to videos. Larger files than the 10 MB upload limit still have to be placed manually.
- **PDF / document node**: offer PDFs for download via links, with a generic (non-trademarked) icon; see the `document` kind. Other types like docx, xlsx, zip are deliberately not allowed yet.
- **Assets, later**: deleting/renaming (needs a reference check across pages), image/SVG editor (lazy, dev-only).
