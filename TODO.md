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

## Next: multi-page (design agreed, see "Pages, ids and routing" in DESIGN.md)

Decided priority: multi-page before the PDF/document node, because it changes the central interfaces (`ContentStore`, `ContentPersistence`, server API, routing); everything built before it would otherwise have to be adapted. The PDF/document node is independent and can be done in a small slice at any time (asset reference checks for delete/rename depend on multi-page).

**Agreed decisions** (details in DESIGN.md): pageId = relative file path without `.json` (lowercase, validated, reserved names blocked); `pgd.json` = tiny site config (no page list), start page `main.json`; query routing (`?page=<pageId>`) behind a router abstraction; everything relative to the folder of `index.html`; menu, header and footer are ordinary content (node type / documents); links reference pageIds.

**Still open**: moved to the backlog below (multi-page is otherwise complete, steps 1–9).

**Rough steps**
1. [x] Base-path cleanup: Vite `base: './'`, relative fetch URLs (`main.json`, `app-mode.json`, `api/*`), `pgd.json` renamed to `main.json`, `ContentStore.loadPage(pageId)` replaces `loadJson(url)` (default page id `main`). Pending: manual check with `yarn dev` and via `server.js`.
2. [x] Page id rules (`src/pages/pageId.ts`, `server/pageId.js`, shared test cases) and the `PageRepository` contract with `HttpPageRepository`; server modules moved to `server/` (see DESIGN.md). 
3. [x] Site config (`pgd.json`, `home` only), `SiteStore`, query routing without `navigate` (plain links), built-in 404 document; see DESIGN.md. Pending: manual check in the browser (`?page=nope`, `?page=` and the plain URL). Further config fields follow with steps 4 and 9.
4. [x] Header and footer as documents (`site/default_header`, `site/default_footer`, overridable per page by `headerId`/`footerId`), replacing the hardcoded components; built-in fallback if missing.
5. [x] `menu` node type (registry + `NODE_TYPES`, tests for the pure parts).
6. [x] Server actions (done; UI is step 7) next to `save-item`: `create-page`, `rename-page`, `delete-page` (after a reference check), dev-only folder listing (like `/api/assets`) for the page picker and consistency checks; same hardening (validated ids, atomic writes, no overwrite on create), with tests.
7. [x] (browser check pending; incl. 7b: page and project properties, protected `site/default_*`) Dev-mode page management UI (add, rename, delete pages; page picker; modal).
8. [x] (browser check pending) Links in text: TipTap Link with `LinkDialog` (page picker or external address), strict `?page=<id>` format, rename/delete rewrite text links (`server/htmlLinks.js`), "Check links" in the page manager (`check-links`). Possible follow-up: sanitise hrefs at render time.
9. [x] (browser check pending) Per-page title/description in the page properties, site title/description in the project properties, `PageMeta` sets `document.title` and the meta description.

## Backlog

- **Pre-rendering / `sitemap.xml`** (undecided): optional later build step, CI preferred over `server.js`; the publishing approach has to be decided first. Without it crawlers that do not run JavaScript only see the static `index.html` title and no per-page description.
- **Site config extras**: optional `format` version marker (no migration needed while there is no content in the wild).
- **Menu node**: hover and arrow-key navigation of dropdowns; predefined action items (e.g. theme switch, only actions registered during component development); a page search in the target picker (see page picker search).
- **Reserved prefix**: whether the router should refuse `site/…` as a navigable page (header/footer documents are normal documents).
- **Client-side navigation**: optional `navigate` (pushState, Back/Forward, unsaved-edit guard) instead of plain links.
- **Reference check at scale**: the rename/delete/check-links scans read every page document; add an index cache if thousands of pages make it slow. A flat page list may also need a practical limit (currently 200 rows rendered, searchable).
- **Browser checks pending**: step 9 (page/site title and description). Steps 1–8 were tested.
- **Duplicated rules**: page id rules and protected pages exist in client and server (`shared/pageIdCases.json` tests the ids; `PROTECTED_PAGES` / `PROTECTED_PAGE_IDS` must be kept in sync by hand).

- **Page picker search**: the page selects (link dialog, properties, menu) need a search/filter for sites with many pages.
- **Render-time href sanitising**: stored text is rendered unsanitised; strip disallowed hrefs when rendering (see DESIGN.md, links in text).

- **Mobile editing (dev mode)**: priority is the production rendering on phones; editing there is secondary but should offer basic capabilities (no Docker/git on such devices, so the content server must be reachable remotely). Known problems on phone-sized screens: node controls and some editor icons overflow and cannot be used (wrap/scroll the controls, smaller gaps); when scrolling long editor content the TipTap `EditorMenu` leaves the screen (maybe keep it that way, or make it sticky inside the modal body).

- **Hidden / draft pages** (low priority): a flag per menu entry to hide it from the menu, and a flag in the page's root props that makes the page render empty.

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
