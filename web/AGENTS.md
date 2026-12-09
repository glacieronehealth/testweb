# AGENTS.md — Fraenk

Guidance for AI agents (and humans) working in this repository. Read this first.

## What this project is

**Fraenk** is a browser-based editor (CMS) for **static websites**.

- **Content lives in JSON files.** All page content (text blocks, later: images, lists, tables, …) is data, never hardcoded in components.
- **React renders the content.** Vite builds the static site; the React app loads the JSON and renders it in the browser.
- **Editor and site are the same codebase.** In dev mode the components show editing controls; in production they render as a plain static site with no server-side runtime — a deliberately small attack surface.

Fraenk was started because off-the-shelf solutions (Tina CMS, 11ty, Sveltia) turned out to be too tightly coupled to cloud offerings.

**The project is in an early phase.** Several required features (content persistence, multi-page/routing/menus, more node types) are planned but not yet implemented. See [Known gaps](#known-gaps--planned-work).

## Repository layout

```
/work
├── AGENTS.md            ← this file
├── server.js            ← content-editing server (plain Node, no deps) — see below
├── run.sh, Dockerfile   ← planned at this level; currently live in the PARENT folder of /work
│                          (outside this container's project tree) and will be moved in
│                          during the project cleanup — do not create them
└── fraenk-app/          ← the Vite + React + TypeScript app (yarn)
    ├── public/
    │   ├── fraenk.json     ← the content file (single site, single page for now)
    │   └── app-mode.json   ← render mode: "production" | "dev" (raw JSON string)
    └── src/
        ├── components/    ← one component per node type + page frame (Header/Footer)
        ├── interfaces/    ← shared contracts (TreeNode, NodeComponentProps, ControlHandlers)
        └── stores/        ← MobX state (RootStore → ContentStore, EditorStore, ModeStore)
```

## Commands (yarn)

App commands run from `fraenk-app/`. **All `yarn`/`node` invocations must run inside the Docker container** (supply-chain safety — see [Docker & security](#docker--security-policy)).

| Command | Effect |
|---|---|
| `yarn dev` | Vite dev server (HMR), default port 5173. `predev` writes `public/app-mode.json` = `$APP_MODE`, default `production`. |
| `yarn build` | `tsc -b && vite build` → `dist/`. `prebuild` always writes `app-mode.json` = `"production"`. |
| `yarn lint` | ESLint. |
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
- Content is a tree of `TreeNode`s (`src/interfaces/TreeNode.tsx`): `{ id, type, props?, children? }`.
- `type` is currently `'section' | 'text' | 'list'`; only `text` has a dedicated component. `section`/`list` render their children directly in `Page.tsx` — replace with real components as they are implemented.
- The root is a single `TreeNode` (`public/fraenk.json`). Multi-page sites, folder structures, routing and menus are planned and will need new interfaces and mechanisms — the content model is **not frozen**.
- `Header`/`Footer` are hardcoded components: the page frame is code, the page body is JSON.

### Rendering
- `Page.tsx` holds the single dispatch point (`renderNode` switch on `node.type`). Adding a node type = implement a component + one case in the switch + extend the `type` union.
- Node components receive only `{ node }` (`NodeComponentProps`) and read stores via `useStores()` — they stay self-contained and mode-aware.

### State (MobX)
- `RootStore` composes three single-responsibility stores; components access them through the `useStores()` context and are wrapped with `observer`.
- `ContentStore` — owns the content tree and **all** mutations (`updateNodeProps`, `addChild`, `removeNode`, …).
- `EditorStore` — UI state: which node is selected / in edit mode (exactly one at a time).
- `ModeStore` — the render mode (`production` / `dev`).

### Editing UI
- Edit/delete controls are plain buttons in the component, driven via `ControlHandlers`.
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
| `POST /api/action` | JSON body, ≤ 1 MB. `ping` is implemented; **`save-item` is a STUB** — intended contract: the client POSTs the modified node/content and the server writes it back into the JSON content file. **Not implemented yet** (the client-side save call is missing as well). |
| `POST /api/upload?name=…` | Raw bytes, ≤ 10 MB → `./uploads/`; refuses to overwrite existing files (`EEXIST` → 409). |

Built-in hardening: request-body size limits, path checks, no-overwrite uploads. The server binds `0.0.0.0` — do not expose it beyond trusted networks.

## Docker & security policy

- **All `yarn`/`node` commands must run inside the Docker container** to mitigate supply-chain attacks and other software-project risks. `run.sh` and `Dockerfile` belong at the repo root; **they currently live in the parent folder of `/work` (outside this container's project tree) and will be moved in during the project cleanup.**
- Production = pure static files → minimal attack surface, hostable anywhere (GitHub Pages is the target, but any webserver works).
- Text content is TipTap HTML rendered via `dangerouslySetInnerHTML`. Trust boundary: the content is author-written. If arbitrary or third-party input can ever reach the JSON files, sanitize before rendering.

## Coding standards

- TypeScript with `verbatimModuleSyntax` + `allowImportingTsExtensions`: **imports use explicit `.ts`/`.tsx` extensions** — keep it that way.
- Follow SOLID:
  - **D**: stores and components depend on the interfaces in `src/interfaces/`, not on each other's internals.
  - **S**: each store has one responsibility; they are composed in `RootStore`, not subclassed.
  - **O/C**: new node types are added without modifying existing components (the `Page.tsx` switch is the single controlled extension point).
  - **I**: `NodeComponentProps` / `ControlHandlers` are the contracts between components and the store world.
- Keep the structure clear: components in `components/`, contracts in `interfaces/`, state in `stores/`.
- `yarn lint` and `yarn build` (tsc) must pass before a change is considered done.
- No test suite exists yet; introduce one as the project stabilizes.

## Known gaps & planned work

- **Content persistence** (`save-item`) is a stub on both sides — planned as one of the next steps.
- **Multi-page**: folder structures, routing, menus, per-page content — planned; interfaces and mechanisms are not designed yet.
- **Node types** `section` and `list` have no dedicated components yet.
- **Docker files** (`run.sh`, `Dockerfile`) are not yet in the tree (see above).
- **README inconsistency**: `fraenk-app/README.md` says to start the server with `node ../server.js`, but `server.js` resolves paths relative to the CWD and must be run from the repo root (`node server.js`) — the README should be corrected.
- Minor: `ModeStore.loadJson` swallows fetch errors silently (empty `catch`); the root node cannot be deleted (intentional for now).

## Pointers

- App README: `fraenk-app/README.md`
- Vite config: `fraenk-app/vite.config.ts` (note `ALLOWED_HOSTS` support for container access)
- ESLint config: `fraenk-app/eslint.config.js`

## Things to note
 1.  README.md: currently, the server.js script resolves the folder ./fraenk-app/dist relative to the current working directory and must therefore be run from the directory where it resides.
 2.  ModeStore.loadJson  has an empty  catch  (silent failure) — noted as a minor gap.
 3.  server.js  binds  0.0.0.0  — documented as "don't expose beyond trusted networks". 
