# DESIGN.md — Static Page Doctor (PgD)

Architecture and design decisions. Rules for contributors/agents are in [AGENTS.md](AGENTS.md), open work in [TODO.md](TODO.md). Keep this file in sync when behaviour changes.

## Data model
- Content is a tree of `TreeNode`s (`src/interfaces/TreeNode.ts`): `{ id, type, props?, children? }`.
- `type` is one of `NODE_TYPES` (`'section' | 'text' | 'image' | 'panel' | 'cell'`). Lists are not a node type: TipTap text provides bulleted/numbered lists, containers and panels cover layout.
- The root is a `section` container `TreeNode` (`public/pgd.json`) whose children are the page body. Only container types (`canHaveChildren` in `tree/treeOperations.ts`) may have children; `CHILD_RULES`/`acceptsChild` define which type may go into which (sections and cells accept anything but cells; panels accept only cells). Fixed nodes (`isFixed`: the root and cells) can be neither removed nor moved; outdent climbs to the nearest ancestor that accepts the node, so it skips cells and panels. Multi-page sites, folder structures, routing and menus are planned and will need new interfaces and mechanisms — the content model is **not frozen**.
- **Panel**: `{ type: 'panel', props: { columns: number[], rows: number } }`. `columns` are relative widths (2–4 integers, each 1–12, e.g. `[1, 4, 1]`); every row repeats them. Children are `cell` nodes in row-major order (`columns.length * rows`), each a container for arbitrary nodes. `tree/panelLayout.ts` validates layouts and `applyPanelLayout` resizes a panel keeping cell positions; cells that no longer fit are merged into the nearest remaining cell, content is never lost.
- `Header`/`Footer` are hardcoded components: the page frame is code, the page body is JSON.

## Rendering
- `components/nodeRegistry.ts` maps node types to components (`componentFor`, `addableTypes`); components are registered in `components/registerNodeTypes.ts` (imported once in `main.tsx`), so containers can render children without circular imports. `NodeRenderer` renders any node through the registry. Adding a node type = implement a component + one `registerNodeType` line (with the label shown in the add picker) + extend `NODE_TYPES`.
- `Container` is the component for `section` and `cell`: it renders its children and, in dev mode, an `AddNode` control (type picker limited by `acceptsChild`; appends to that container; disabled while a node is being edited). `Panel` renders a `PanelGrid` of its cells; its lazy-loaded `PanelEditing` offers ratio presets, a custom ratio field with validation and the row count, with a live preview. Layout changes are applied immediately (`ContentStore.updatePanelLayout`) and saved/cancelled with the edit.
- Node components receive only `{ node }` (`NodeComponentProps`). They render their content inside `NodeFrame`, which handles the mode and the edit controls. Node components **must be wrapped with `observer`**, otherwise they do not re-render when the node's props change (e.g. after save/cancel).

## State (MobX)
- `RootStore` composes single-responsibility stores; components access them through `useStores()` (`stores/StoreContext.ts`) and are wrapped with `observer`.
- `ContentStore` — owns the content tree and **all** mutations (`updateNodeProps`, `addNodeAndSave`, `removeNodeAndSave`, `moveAndSave(id, 'up' | 'down' | 'indent' | 'outdent')`, plus `canMove`). Structural changes run through `mutateAndSave`: persisted immediately, rolled back on failure. The tree algorithms themselves are pure functions in `tree/treeOperations.ts`; new nodes come from `tree/createNode.ts`.
- MobX pitfall: with observable trees, never use the value of `x ??= {}` — re-read `x` after assigning (the expression yields the raw object, not the observable).
- `EditorStore` — UI state: which node is selected / in edit mode (exactly one at a time).
- `ModeStore` — the render mode (`production` / `dev`).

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
- Assets live in `<content dir>/uploads/<YYYY>/<MM>/<file>` (identical in `public/` and `dist/`; Vite copies `public/` to `dist/`). Allowed types (allow-list in `assetStore.js`): jpg, jpeg, png, webp, gif, avif, svg (images), mp4, mpeg (video), pdf (document).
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

Plain Node (`node:http`), zero dependencies, port 8080, run from the repo root:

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
