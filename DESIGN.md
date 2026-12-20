# DESIGN.md — Static Page Doctor (PgD)

Architecture and design decisions. Rules for contributors/agents are in [AGENTS.md](AGENTS.md), open work in [TODO.md](TODO.md). Keep this file in sync when behaviour changes.

## Data model
- Content is a tree of `TreeNode`s (`src/interfaces/TreeNode.ts`): `{ id, type, props?, children? }`.
- `type` is one of `NODE_TYPES` (`'section' | 'text' | 'image' | 'panel' | 'cell'`). Lists are not a node type: TipTap text provides bulleted/numbered lists, containers and panels cover layout.
- The root is a `section` container `TreeNode` (`public/main.json`) whose children are the page body. Only container types (`canHaveChildren` in `tree/treeOperations.ts`) may have children; `CHILD_RULES`/`acceptsChild` define which type may go into which (sections and cells accept anything but cells; panels accept only cells). Fixed nodes (`isFixed`: the root and cells) can be neither removed nor moved; outdent climbs to the nearest ancestor that accepts the node, so it skips cells and panels. Multi-page sites, routing and menus are planned (see "Pages, ids and routing (planned)") and will need new interfaces and mechanisms — the content model is **not frozen**.
- **Panel**: `{ type: 'panel', props: { columns: number[], rows: number } }`. `columns` are relative widths (2–4 integers, each 1–12, e.g. `[1, 4, 1]`); every row repeats them. Children are `cell` nodes in row-major order (`columns.length * rows`), each a container for arbitrary nodes. `tree/panelLayout.ts` validates layouts and `applyPanelLayout` resizes a panel keeping cell positions; cells that no longer fit are merged into the nearest remaining cell, content is never lost.
- `Header`/`Footer` render the header/footer *documents* (JSON, see "Pages, ids and routing"); the page frame is code, everything in it is content.

## Pages, ids and routing
Agreed design for multi-page; **partly implemented** (pages, ids, site config, query routing and the 404 document work; header/footer documents work; the menu and page management are still to do; open points are in TODO.md). Today the site has one page, `public/main.json`.
- **Page documents**: each page is one JSON file with the tree described above (root `section`). The start page is `main.json`. Page-level settings (title, description, `headerId`, `footerId`) live in the root node's `props`. Many small files: a damaged file only breaks its own page, git merges stay local, and thousands of pages need no central list.
- **pageId = relative file path without `.json`**, relative to the content directory (`public/` in component development, `dist/` otherwise), e.g. `main`, `business_reports/2026/q1`. The id is stable: moving a page in the menu never renames a file. Renaming a page changes its id and needs the link-integrity check. The last segment is what URLs would call the "slug"; there is no separate slug.
- **Id rules** (implemented): `src/pages/pageId.ts` (client) and `server/pageId.js` (server) implement the same rules, **without sharing code** (`server.js` stays plain Node with no build step; the app stays strictly typed), and are both tested against `shared/pageIdCases.json`. Rules: `/`-separated segments of lowercase `[a-z0-9_-]`, first character a letter or digit (lowercase because Windows/macOS file systems are case-insensitive), ≤ 64 characters per segment and ≤ 200 in total, no empty segments, no dots (so no trailing dot and no extension). Blocked in every segment: Windows device names (`con`, `prn`, `aux`, `nul`, `com1`–`com9`, `lpt1`–`lpt9`; reserved with any extension, so `nul.json` would be unusable). Blocked as first segment: our own names (`uploads`, `assets`, `api`, `pgd`, `app-mode`, `index`, `favicon`). Change a rule = change both implementations and the cases file.
- **Page loading** (implemented): the `PageRepository` contract (`interfaces/PageRepository.ts`) with the `HttpPageRepository` adapter loads `<pageId>.json`. A 404, a non-JSON answer (e.g. `index.html` with status 200), a JSON document that is not a node, or an invalid id reject with `PageNotFoundError`; `ContentStore.loadPage` turns that into `notFound` (the 404 page itself is still to be built). `server.js` validates ids of `save-item` with the same rules.
- **`pgd.json` = site config**, deliberately tiny and without a page list (a static host cannot list folders, and one central list would not scale or survive damage). Implemented: `home` (the start page, default `main`), loaded through the `SiteRepository` contract (`HttpSiteRepository`, never rejects) and parsed by `pages/siteConfig.ts` (invalid fields fall back to the defaults, so a missing or damaged file never breaks the site). `defaultHeader` / `defaultFooter` (defaults `site/default_header` / `site/default_footer`; stating them is redundant but explicit). Planned: site `title`, an optional `format` version marker (no migration of the former page-style `pgd.json` is needed).
- **Header, footer and menu are content**: header and footer are ordinary documents (`site/default_header`, `site/default_footer`) rendered like pages (currently one `text` node each: "HEADER" / "FOOTER"); a page may override them with `headerId` / `footerId` in its root props (`pages/pageFrame.ts`, `frameIds`); if a document is missing, nothing is rendered. `RootStore.start` loads site config, page, then header and footer in parallel. `Header`/`Footer` use the shared `PageFrameRegion`. The menu is a node type (items: label, target pageId; stored in the item, so no fetching of target pages is needed).
- **Links** (menu items, TipTap text links) reference a pageId and are resolved by the router at render time. A missing target shows the 404 page. The loader must treat a non-JSON answer (some hosts return `index.html` with status 200) like a 404.
- **Routing** (implemented): query routing, `index.html?page=<pageId>`; no parameter = the home page (`./`). All knowledge of the URL scheme lives in `src/pages/pageLocation.ts` (`requestedPageId(search)`, `pageHref(pageId, home)`), so real paths or pre-rendering can replace that one module later. Links are plain `<a href>` (via `SiteStore.href`), so following one reloads the app; there is deliberately no client-side `navigate` (no pushState/popstate handling, no guard for unsaved edits needed). It can be added later behind the same module if reloads feel slow. Start-up: `RootStore.start(search)` loads the site config, then the requested page. An invalid or unknown id shows the built-in 404 document (`NotFound.tsx`: message plus a link to the home page, omitted if the home page itself is missing). Pre-rendering is an optional build step (preferably in CI, never required at runtime; `server.js` stays free of the Vite toolchain).
- **Base path**: everything is relative to the folder `index.html` is served from (Vite `base: './'`, relative fetch URLs such as `main.json`, `app-mode.json`, `api/action`; implemented). `server.js` resolves saves against its content directory; the client only sends pageIds.
- **Dev mode**: besides the actions below, `server.js` will offer a folder listing (like `GET /api/assets`) for the page picker and consistency checks (orphans, broken links). It never replaces the document structure; production needs nothing of it.

## Rendering
- `components/nodeRegistry.ts` maps node types to components (`componentFor`, `addableTypes`); components are registered in `components/registerNodeTypes.ts` (imported once in `main.tsx`), so containers can render children without circular imports. `NodeRenderer` renders any node through the registry. Adding a node type = implement a component + one `registerNodeType` line (with the label shown in the add picker) + extend `NODE_TYPES`.
- `Container` is the component for `section` and `cell`: it renders its children and, in dev mode, an `AddNode` control (type picker limited by `acceptsChild`; appends to that container; disabled while a node is being edited). `Panel` renders a `PanelGrid` of its cells; its lazy-loaded `PanelEditing` offers ratio presets, a custom ratio field with validation and the row count, with a live preview. Layout changes are applied immediately (`ContentStore.updatePanelLayout`) and saved/cancelled with the edit.
- Node components receive only `{ node }` (`NodeComponentProps`). They render their content inside `NodeFrame`, which handles the mode and the edit controls. Node components **must be wrapped with `observer`**, otherwise they do not re-render when the node's props change (e.g. after save/cancel).

## State (MobX)
- `RootStore` composes single-responsibility stores; components access them through `useStores()` (`stores/StoreContext.ts`) and are wrapped with `observer`. Each document (page, header, footer) has its own `ContentStore` (`contentStore`, `headerStore`, `footerStore`); node components get theirs via `useContentStore()` (`ContentStoreProvider` set by `PageFrameRegion`; default = the page), never from `RootStore`. `EditorStore` stays global (selection by node id).
- `ContentStore` — owns the content tree and **all** mutations (`updateNodeProps`, `addNodeAndSave`, `removeNodeAndSave`, `moveAndSave(id, 'up' | 'down' | 'indent' | 'outdent')`, plus `canMove`). Structural changes run through `mutateAndSave`: persisted immediately, rolled back on failure. The tree algorithms themselves are pure functions in `tree/treeOperations.ts`; new nodes come from `tree/createNode.ts`.
- MobX pitfall: with observable trees, never use the value of `x ??= {}` — re-read `x` after assigning (the expression yields the raw object, not the observable).
- `EditorStore` — UI state: which node is selected / in edit mode (exactly one at a time).
- `ModeStore` — the render mode (`production` / `dev`).
- `SiteStore` — the site config (`pgd.json`) and the URL ↔ pageId mapping (`pageIdFor(search)`, `href(pageId)`). `RootStore.start(search)` orchestrates start-up (site config, then page).

## Editing UI
- `NodeFrame` (generic wrapper; `container` marks grouping nodes) + `NodeControls` (move up/down/outdent/indent, edit/save/cancel, delete; edit only if the node has an editor; moves and delete not for fixed nodes; moves are disabled while any node is being edited) are shared by all node components; the edit lifecycle lives in `useNodeActions(node)` (contract: `NodeActions`). A node component passes an optional `editor` element to `NodeFrame`, shown in place of the content while editing.
- The TipTap rich-text editor (`TextEditing.tsx`) is **lazy-loaded** (`React.lazy`) so it is code-split out of the production bundle.

### Modal editing
Editors (text, image, asset browser) are shown in a modal above the page instead of in place; the modal is removed when the edit ends (save or cancel).
- `Modal.tsx`: one shared component rendered through a portal: `role="dialog"`, `aria-modal`, focus trap, focus returns to the opener, body scroll lock (`body.modalOpen`). Header, scrolling body, optional footer; full screen below 640px, centred max-width dialog above.
- `modalStack.ts` (pure, unit-tested) tracks open modals; only the topmost reacts to Escape/Tab, so nested modals (image editor → `AssetBrowser` → upload) close one by one.
- `NodeFrame` renders the node's `editor` in a `Modal` (default `presentation="modal"`) with Save/Cancel in the footer; the node content stays visible behind it and follows the edits live. Escape = Cancel (ignored while saving). Backdrop clicks do nothing, so edits are never lost by accident.
- `AssetBrowser` wraps itself in a `Modal`; Escape in its upload view returns to the list.
- Panels use `presentation="inline"`: their live preview of the layout must stay visible in the page.
- Mounted only while editing; editors stay lazy-loaded, so production never loads them. State stays in `EditorStore` (the modal only consumes it).

## Assets & images
- Assets live in `<content dir>/uploads/<YYYY>/<MM>/<file>` (identical in `public/` and `dist/`; Vite copies `public/` to `dist/`). Allowed types (allow-list in `server/assetStore.js`): jpg, jpeg, png, webp, gif, avif, svg (images), mp4, mpeg (video), pdf (document).
- Optional sidecar `<name>.json` per file: `{ filename, title?, alt?, description?, keywords?: string[] }`; `filename` links it to its file. Files without sidecar are still listed. One file per asset keeps parallel edits conflict-free.
- `image` node: `props: { src, alt?, caption? }`, `src` is relative to the base URL (`assetUrl()` in `src/assets/assetLogic.ts`). Production renders a plain `<figure><img loading="lazy">`; `ImageEditing` and `AssetBrowser` are lazy-loaded and dev-only. `AssetUpload` (upload form with sidecar data) is part of the browser. `AssetStore` loads and uploads through the `AssetRepository` contract (`HttpAssetRepository`); filtering is client-side (`assetLogic.ts`).
- SVG must only ever be rendered via `<img>`, never inline.

## Styling
- Global CSS variables in `src/index.css`; per-component SCSS (e.g. `Text.scss`, `Page.scss`) via `sass-embedded`.
- **Responsive / mobile-first is a hard requirement.** Write CSS for narrow screens first and add `min-width` media queries for larger ones. Panels stack their cells in one column below 640px (`$panel-breakpoint` in `Panel.scss`) and use the ratios above that. Every new component must be usable on a phone (no fixed widths, touch-sized controls).
- Icons: import from `src/components/icons.ts` only — that single re-export point keeps the icon library swappable.
- Control buttons (`controls.scss`, `ControlButton`) share one style; they get a semi-transparent white background via a CSS variable so they stay visible on any backdrop.
- The footer is part of the normal page flow (not fixed/sticky). `#root` is a flex column with `min-height: 100svh`; `App` wraps Header, `<main class="appMain">` (flex: 1) and Footer, so short pages still keep the footer at the bottom and long pages push it down.

## server.js (content-editing server)

Plain Node (`node:http`), zero dependencies, port 8080, run from the repo root. `server.js` (repo root) is the entry point with the routes; reusable logic lives in `server/` (`assetStore.js`, `pageId.js`, each with a `*.test.js`, run with `node --test server/`). New server modules go there, not into the repo root. The content directory is `pgd-app/dist` by default; `--component-dev` (or `--component-dev=<dir>`) uses `pgd-app/public` (or `<dir>`) instead, so saves work during `yarn dev`:

| Route | Behavior |
|---|---|
| `GET /app-mode.json` | Always returns `"dev"` — serving `dist/` through this server enables the editor. |
| `GET /api/assets` | JSON list of the asset library, scanned from the content directory. |
| `GET /…` | Static files from `pgd-app/dist/` (path-traversal protected via `safeJoin`). |
| `POST /api/action` | JSON body, ≤ 1 MB. `ping` and `save-item` are implemented: the client (`HttpContentPersistence`) POSTs `{ action, pageId, content }`; the server validates `pageId`, requires the page file to exist, and atomically rewrites `<pageId>.json` in the content directory. |
| `POST /api/upload?name=…&title=…&alt=…&description=…&keywords=a,b` | Raw bytes, ≤ 10 MB → `<content dir>/uploads/YYYY/MM/` (UTC month) plus sidecar `<stem>.json`. Name is sanitised, only allow-listed extensions (no content check; the user is trusted), never overwrites (file or sidecar exists → 409), bad name/type → 400. |

Built-in hardening: request-body size limits, path checks, no-overwrite uploads. The server binds `0.0.0.0` — do not expose it beyond trusted networks.

## Security notes
- Production = pure static files → minimal attack surface, hostable anywhere.
- Text content is TipTap HTML rendered via `dangerouslySetInnerHTML`. Trust boundary: the content is author-written. If arbitrary or third-party input can ever reach the JSON files, sanitize before rendering.
