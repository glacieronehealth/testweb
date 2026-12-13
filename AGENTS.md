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
        ├── tree/          ← pure tree logic (treeOperations, createNode) + unit tests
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
- `type` is one of `NODE_TYPES` (`'section' | 'text' | 'list'`); only `text` has a dedicated component. Types without a component (`section`/`list`) render their children directly in `Page.tsx` — replace with real components as they are implemented.
- The root is a `section` container `TreeNode` (`public/fraenk.json`) whose children are the page body. Only container types (`canHaveChildren` in `tree/treeOperations.ts`) may have children; the root can be neither removed nor moved. Multi-page sites, folder structures, routing and menus are planned and will need new interfaces and mechanisms — the content model is **not frozen**.
- `Header`/`Footer` are hardcoded components: the page frame is code, the page body is JSON.

### Rendering
- `components/nodeRegistry.ts` maps node types to components (`componentFor`, `addableTypes`); components are registered in `components/registerNodeTypes.ts` (imported once in `main.tsx`), so containers can render children without circular imports. `NodeRenderer` renders any node through the registry. Adding a node type = implement a component + one `registerNodeType` line (with the label shown in the add picker) + extend `NODE_TYPES`.
- `Section` is the container component: it renders its children and, in dev mode, an `AddNode` control (type picker; appends to that container; disabled while a node is being edited).
- Node components receive only `{ node }` (`NodeComponentProps`). They render their content inside `NodeFrame`, which handles the mode and the edit controls. Node components **must be wrapped with `observer`**, otherwise they do not re-render when the node's props change (e.g. after save/cancel).

### State (MobX)
- `RootStore` composes single-responsibility stores; components access them through `useStores()` (`stores/StoreContext.ts`) and are wrapped with `observer`.
- `ContentStore` — owns the content tree and **all** mutations (`updateNodeProps`, `addNodeAndSave`, `removeNodeAndSave`, `moveUp/Down/indent/outdentAndSave`). Structural changes run through `mutateAndSave`: persisted immediately, rolled back on failure. The tree algorithms themselves are pure functions in `tree/treeOperations.ts`; new nodes come from `tree/createNode.ts`.
- MobX pitfall: with observable trees, never use the value of `x ??= {}` — re-read `x` after assigning (the expression yields the raw object, not the observable).
- `EditorStore` — UI state: which node is selected / in edit mode (exactly one at a time).
- `ModeStore` — the render mode (`production` / `dev`).

### Editing UI
- `NodeFrame` (generic wrapper; `container` marks grouping nodes) + `NodeControls` (edit/save/cancel/delete buttons; edit only if the node has an editor, delete not for the root) are shared by all node components; the edit lifecycle lives in `useNodeActions(node)` (contract: `NodeActions`). A node component passes an optional `editor` element to `NodeFrame`, shown in place of the content while editing.
- The TipTap rich-text editor (`TextEditing.tsx`) is **lazy-loaded** (`React.lazy`) so it is code-split out of the production bundle.

### Styling & assets
- Global CSS variables in `src/index.css`; per-component SCSS (e.g. `Text.scss`, `Page.scss`) via `sass-embedded`.
- Icons: import from `src/components/icons.ts` only — that single re-export point keeps the icon library swappable.

## server.js (content-editing server)

Plain Node (`node:http`), zero dependencies, port 8080, run from the repo root:

| Route | Behavior |
|---|---|
| `GET /app-mode.json` | Always returns `"dev"` — serving `dist/` through this server enables the editor. |
| `GET /…` | Static files from `fraenk-app/dist/` (path-traversal protected via `safeJoin`). |
| `POST /api/action` | JSON body, ≤ 1 MB. `ping` and `save-item` are implemented: the client (`HttpContentPersistence`) POSTs `{ action, pageId, content }`; the server validates `pageId`, requires the page file to exist, and atomically rewrites `<pageId>.json` in the content directory. |
| `POST /api/upload?name=…` | Raw bytes, ≤ 10 MB → `./uploads/`; refuses to overwrite existing files (`EEXIST` → 409). |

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

- **Adding/moving nodes**: the tree operations and store methods exist and are tested, but the UI for moving is missing: up/down and indent/outdent controls (to be disabled while a node is being edited, since saving persists pending edits), and a `panel` node (column-ratio array + rows).
- **Multi-page**: folder structures, routing, menus, per-page content — planned; interfaces and mechanisms are not designed yet.
- **Node type** `list` has no component yet (not offered in the add picker). A newly added text node does not enter edit mode automatically.
- Minor: the root node cannot be deleted (intentional for now); `ModeStore.loadJson` only logs fetch errors and stays in production mode.

## Pointers

- App README: `fraenk-app/README.md`
- Vite config: `fraenk-app/vite.config.ts` (note `ALLOWED_HOSTS` support for container access)
- ESLint config: `fraenk-app/eslint.config.js`

## Things to note
1.  server.js  binds  0.0.0.0  — documented as "don't expose beyond trusted networks".
