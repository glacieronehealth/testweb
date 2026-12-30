# AGENTS.md — Static Page Editor (SPEd)

Guidance for AI agents (and humans) working in this repository. Read this first.

## What this project is

**Static Page Editor** is a browser-based editor (CMS) for **static websites**.

- **Content lives in JSON files.** All page content (text blocks, images, tables, …) is data, never hardcoded in components.
- **React renders the content.** Vite builds the static site; the React app loads the JSON and renders it in the browser.
- **Editor and site are the same codebase.** In dev mode the components show editing controls; in production they render as a plain static site with no server-side runtime — a deliberately small attack surface.

SPEd was started because off-the-shelf solutions (Tina CMS, 11ty, Sveltia) turned out to be too tightly coupled to cloud offerings.

**The project is in an early phase.** Multi-page support (pages, routing, menus, header/footer documents) is implemented; several other features (more node types, moving nodes, …) are planned but not yet implemented. See the backlog and known gaps in [TODO.md](TODO.md).

## Repository layout

```
/                        ← repository root (actual name may depend on environment, e.g. inside Docker container)
├── AGENTS.md            ← this file
├── DESIGN.md            ← architecture and design decisions
├── TODO.md              ← current plan, backlog, known gaps
├── README.md            ← project description (public)
├── LICENSE              ← Apache License 2.0
├── server.js            ← content-editing server entry point (plain Node, no deps) — see below
├── server/              ← modules of server.js (assetStore.js, bundleId.js, bundleStore.js, pageId.js, pageStore.js, pageReferences.js, htmlLinks.js) with their tests: `(cd server && node --test)` (run in the container)
├── shared/              ← data shared by tests of server and app (pageIdCases.json); no shared code, see DESIGN.md
├── run.sh               ← provides a shell in a node:24 container to run the project (all but production mode)
├── Dockerfile           ← Dockerfile for the node:24 container
│
└── sped-app/            ← the Vite + React + TypeScript app (yarn)
    ├── showcase/           ← content set of the showcase/documentation site (same layout as public/ plus pages/); deployed to GitHub Pages by .github/workflows/showcase.yml
    ├── public/             ← minimal template for a new site (default content set)
    │   ├── main.json       ← the start page (content file)
    │   ├── sped.json       ← site config (`home`, `defaultHeader`, `defaultFooter`)
    │   ├── site/           ← default_header.json, default_footer.json (header/footer documents)
    │   └── app-mode.json   ← render mode: "production" | "dev" (raw JSON string)
    └── src/
        ├── components/    ← one component per node type, shared NodeFrame/NodeControls, nodeRegistry, page frame (Header/Footer)
        ├── style/         ← pure node styling logic (palette, spacing, props → CSS variables) + unit tests
        ├── interfaces/    ← shared contracts (TreeNode, NodeComponentProps, NodeActions, ContentPersistence, PageRepository, SiteConfig/SiteRepository, EditorAdapter)
        ├── hooks/         ← shared React hooks (useNodeActions)
        ├── tree/          ← pure tree logic (treeOperations, panelLayout, createNode) + unit tests
        ├── pages/         ← pure page logic (pageId rules, site config parsing, query routing) + unit tests
        ├── utils/         ← small shared helpers (newId.ts — ids that also work in insecure contexts)
        └── stores/        ← MobX state (RootStore → ContentStore, SiteStore, PageAdminStore, EditorStore, ModeStore, FormattingStore; useStores() / useContentStore() in StoreContext.ts)
```

## Commands (yarn)

App commands run from `sped-app/`. **All `yarn`/`node` invocations must run inside the Docker container** (supply-chain safety — see [Docker & security](#docker--security-policy)).

| Command | Effect |
|---|---|
| `yarn dev` | Vite dev server (HMR), default port 5173. `predev` writes `app-mode.json` = `$APP_MODE` (default `production`) into the content set (`public/`, or `$VITE_PUBLIC_DIR`, e.g. `VITE_PUBLIC_DIR=showcase yarn dev`). |
| `yarn build` | `tsc -b && vite build` → `dist/`. `prebuild` always writes `app-mode.json` = `"production"` (into `$VITE_PUBLIC_DIR`, default `public`). `VITE_PUBLIC_DIR=showcase yarn build` builds the showcase content set. |
| `yarn lint` | ESLint. |
| `yarn test` | Vitest unit tests (`src/**/*.test.ts`, node environment, pure logic only). |
| `yarn preview` | Serves the built `dist/` locally. |
| `node server.js` | Content-editing server, port 8080. **Run from the repo root**; paths of the options are resolved against the CWD. `--site=<dir>` (default `./sped-app/dist`) is the directory served (normally `sped-app/dist`), `--content=<dir>` (default `./sped-app/dist`) the directory pages/assets are read from and saved to (e.g. `sped-app/public` or `sped-app/showcase` together with `yarn dev`, Vite proxies `/api` to it). Also `--host` (listen on 0.0.0.0, trusted networks only), `--port=<port>`, `--help`. Example: `node server.js --site=sped-app/dist --content=sped-app/dist`. |

The build **generates** all static assets (HTML/JS/CSS). The JSON content files in `public/` and `showcase/` are user-authored data, not build output — Vite merely copies them into `dist/`.

## The three modes

| Mode | Meaning | How to start |
|---|---|---|
| **component development** | Develop/debug React components | `yarn dev` — optionally `APP_MODE=dev yarn dev` to also see the editing controls; unset/`production` shows the static layout. |
| **dev** (content editing) | Use the running site to edit the JSON content | `yarn build`, then `node server.js --site=… --content=…` (server forces the mode to `dev`). |
| **production** | React purely renders the static content, no editing UI | `yarn build`, serve `dist/` with any plain web server (GitHub Pages is a target; any other webserver works). |

The mode is read from `app-mode.json` by `ModeStore` at startup: `"dev"` shows the editing controls, `"production"` renders without them. End users never edit this file manually — it is set by the build scripts (`APP_MODE`) or overridden by `server.js`.

## Documentation map

- **[DESIGN.md](DESIGN.md)** — architecture: data model, rendering, MobX stores, editing UI, assets, styling, `server.js`, security notes. Read it before changing structure; update it when behaviour changes.
- **Multi-page design** (implemented; pageId = file path, `sped.json` as site config, `main.json` as start page, query routing, relative base path): see "Pages, ids and routing" in DESIGN.md.
- **[TODO.md](TODO.md)** — current plan, backlog and known gaps. Tick off / remove items when done and record the outcome in DESIGN.md.

Key invariants (details in DESIGN.md): node components receive only `{ node }` and **must be wrapped with `observer`**; all content mutations go through the document's `ContentStore` (node components get it via `useContentStore()`, not `useStores()`; page, header and footer each have one); new node types are added via the registry (`registerNodeTypes.ts`) + `NODE_TYPES`; icons only via `src/components/icons.ts`; CSS is **mobile-first** (hard requirement); `server.js` runs from the repo root and binds `localhost` unless `--host` is given (then `0.0.0.0`, trusted networks only).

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

## Pointers

- App README: `sped-app/README.md`
- Vite config: `sped-app/vite.config.ts` (note `ALLOWED_HOSTS` support for container access)
- ESLint config: `sped-app/eslint.config.js`
