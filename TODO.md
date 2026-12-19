# TODO.md — Static Page Doctor (PgD)

Open work and decisions. Architecture is in [DESIGN.md](DESIGN.md), rules in [AGENTS.md](AGENTS.md). Remove items when done; record the outcome in DESIGN.md.

After every step: `yarn lint`, `yarn build`, `yarn test` (inside the container) must pass; update DESIGN.md/AGENTS.md if behaviour changes.

## Current plan (cleanup before new features)

1. [x] **Docs split**: `DESIGN.md` (architecture) and `TODO.md` (open work); `AGENTS.md` keeps only rules.
2. [x] **Control icon background**: `--control-bg` / `--control-bg-hover` in `index.css`, applied in `controls.scss` (border, shadow, 36px touch size, focus ring) and `AddNode.scss`. Pending: visual check in the browser.
3. [x] **Footer in normal flow**: `position: fixed` removed from `Footer.scss`; `App` uses `.app` / `.appMain` flex layout inside the existing `#root` flex column. Pending: visual check with a long page (the '+' of `AddNode` must be reachable).
4. [x] **Favicon and title**: `public/favicon.svg`, title, relative favicon `href`, package name `pgd-app`, Vite leftovers removed. `public/favicon-bolt.svg` is an alternative icon (kept on purpose, currently unreferenced). `public/apple-touch-icon.png` (180×180) and `public/favicon.ico` (16/32/48 px, generated from the PNG with ImageMagick) are linked in `index.html`.
5. [x] **Modal editing** (see "Modal editing" in DESIGN.md): `Modal` + `modalStack` (tested), text and image editors and `AssetBrowser` in modals, panel editing stays inline (live preview), backdrop clicks are ignored instead of dirty-state handling. Pending: manual check in the browser (focus trap, Escape, nested browser, phone layout, TipTap menu inside the modal).
6. [x] **PDF placeholder in the asset browser**: `AssetBrowser` shows `src/assets/pdf-placeholder.svg` (via `<img>`) as thumbnail of `document` assets. Not reachable in the UI yet: it needs the PDF / document node (backlog).

## Next: multi-page (raw sketch, to be discussed before implementation)

Decided priority: multi-page before the PDF/document node, because it changes the central interfaces (`ContentStore`, `ContentPersistence`, server API, routing); everything built before it would otherwise have to be adapted. The PDF/document node is independent and can be done in a small slice at any time (asset reference checks for delete/rename depend on multi-page).

**Open design decisions**
- **Site manifest**: one `site.json` (site title, page tree with `id`, `slug`, `title`, children = folders/sub-pages, menu flags) next to the page files. Page files stay flat and addressed by a logical `pageId` (`<pageId>.json`, existing regex, no paths) — the folder structure lives in the manifest, never in the file system, so path-traversal risks stay as they are. The current `pgd.json` would become the home page (`index`).
- **Routing on static hosting** (no server-side rewrites on e.g. GitHub Pages): (a) hash routes `#/about` — trivial, one `index.html`, but poor for SEO and sharing; (b) History API + one generated `index.html` per route at build time (copy of the app shell into `about/index.html`, plus `404.html` fallback) — real URLs, still no runtime server; (c) full pre-rendering (static HTML with content) — best for SEO, biggest effort. Recommendation: start with (b), keep (c) open.
- **Base path**: already a latent problem. `ContentStore.loadJson("/pgd.json")`, `ModeStore` (`/app-mode.json`) and several URLs are absolute, and relative `href`s break on nested routes. Introduce one helper based on `import.meta.env.BASE_URL` (like `assetUrl()`) and use it everywhere.
- **Menu**: derived from the manifest (`Header` navigation, later possibly footer menus), mobile-first (collapsible). Editing the menu = editing the manifest in dev mode.
- **Internal links**: link to a `pageId`, resolved to the current path at render time, so renaming or moving a page never breaks links. A TipTap link extension (page picker) and a link-integrity check on delete/rename.
- **Stores**: new `SiteStore` (manifest, current page from the route) next to a `ContentStore` that loads/saves one page by id; `EditorStore` must deselect and guard unsaved edits on navigation.
- **Server**: new actions next to `save-item`: `create-page`, `rename/move-page`, `delete-page` (after a reference check), `save-site` (manifest); same hardening (validated ids, atomic writes, no overwrite on create).
- **Per page**: title/description (meta tags, `document.title`), 404 page for unknown routes.

**Rough steps**
1. Write the design into `DESIGN.md` (manifest format, routing decision, base-path helper); migrate `pgd.json` → `index` page.
2. Base-path helper and routing; read-only multi-page rendering works in production (build generates the route files).
3. Navigation/menu component driven by the manifest.
4. Server actions + persistence contract for pages and manifest, with tests.
5. Dev-mode page management UI (add, rename, move, delete pages; edit titles; modal).
6. Internal page links in text, link integrity checks.

## Backlog

- **Mobile editing (dev mode)**: priority is the production rendering on phones; editing there is secondary but should offer basic capabilities (no Docker/git on such devices, so the content server must be reachable remotely). Known problems on phone-sized screens: node controls and some editor icons overflow and cannot be used (wrap/scroll the controls, smaller gaps); when scrolling long editor content the TipTap `EditorMenu` leaves the screen (maybe keep it that way, or make it sticky inside the modal body).

- **Modal size**: the editing modal (`Modal.scss`, `max-width: 760px`, `max-height: 90vh`) should be somewhat larger on desktop; adjust later.

- **Licensing**: the repository is Apache-2.0 (`LICENSE`). Add SPDX identifiers (`SPDX-License-Identifier: Apache-2.0`) or the traditional boilerplate headers to all source files; consider a `NOTICE` file and a license check in lint.
- **AGENTS.md repository root name**: the layout block uses the container path `/work`; decide on a neutral name (host folder name may change).
- **Trademark search results** (`Markenrecherche.txt.asc`, encrypted): decide where to keep them outside the public repository.

- **Styling options** (per node, stored in `props`, mobile-first): backgrounds of sections/containers, panels and text; text colour; vertical text position (top / centre / bottom); panel row height; more to be collected. Needs a design for how props map to CSS (e.g. a shared style editor and CSS variables) without hardcoding in components.
- **Indent action**: no situation found where `indent` is usable; kept for now, re-evaluate whether it makes sense (or under which rules it should apply).
- **Sidecar editing**: edit title, alt text, description and keywords of existing assets in the asset browser (sidecar is only written on upload so far).
- **Video node**: render mp4/mpeg assets (kind `video`) in production, with a selector limited to videos. Larger files than the 10 MB upload limit still have to be placed manually.
- **PDF / document node**: offer PDFs for download via links, with a generic (non-trademarked) icon (see step 6); see the `document` kind. Other types like docx, xlsx, zip are deliberately not allowed yet.
- **Assets, later**: deleting/renaming (needs a reference check across pages), image/SVG editor (lazy, dev-only).

## Known gaps

- **Panels**: no moving of nodes between cells other than indent/outdent, no per-row ratios, no content types besides text/section/panel yet (images, video planned). Drag and drop for moving nodes is a possible later addition (the store operations stay the same).
- A newly added text node does not enter edit mode automatically (will matter for modal editing: consider opening the modal on add).
- **Multi-page**: see "Next: multi-page" above.
- Minor: the root node cannot be deleted (intentional for now); `ModeStore.loadJson` only logs fetch errors and stays in production mode.
- `server.js` binds `0.0.0.0` — only run it in trusted networks.
