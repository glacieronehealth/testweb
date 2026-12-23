# TODO.md — Static Page Doctor (PgD)

Open work and decisions. Architecture is in [DESIGN.md](DESIGN.md), rules in [AGENTS.md](AGENTS.md). Remove items when done; record the outcome in DESIGN.md.

After every step: `yarn lint`, `yarn build`, `yarn test` (inside the container) must pass; update DESIGN.md/AGENTS.md if behaviour changes.

## Next

- **Publishing and distribution** (in preparation, see the backlog group below): showcase/documentation content set for GitHub Pages (the header menu already links to a `showcase` page that does not exist yet), minimal setup for users.
- **Browser check pending**: the `document` node (add, choose/upload a PDF, link text, opens according to the browser's PDF setting).

## Backlog

### Content and nodes

- **Video node**: render mp4/mpeg assets (kind `video`) in production, with a selector limited to videos. Larger files than the 10 MB upload limit still have to be placed manually.
- **Document node, later**: file size/type next to the link; other types like docx, xlsx, zip are deliberately not allowed yet.
- **Styling options** (per node, stored in `props`, mobile-first): backgrounds of sections/containers, panels and text; text colour; vertical text position (top / centre / bottom); panel row height; more to be collected. Needs a design for how props map to CSS (e.g. a shared style editor and CSS variables) without hardcoding in components.
- **Indent action**: no situation found where `indent` is usable; kept for now, re-evaluate whether it makes sense (or under which rules it should apply).
- **Panels**: no moving of nodes between cells other than indent/outdent, no per-row ratios. Drag and drop for moving nodes is a possible later addition (the store operations stay the same).
- A newly added text node does not enter edit mode automatically (consider opening the modal on add).
- **Render-time href sanitising**: stored text is rendered unsanitised; strip disallowed hrefs when rendering (see DESIGN.md, links in text).

### Menu and pages

- **Menu node**: hover and arrow-key navigation of dropdowns; predefined action items (e.g. theme switch, only actions registered during component development).
- **Page picker search**: the page selects (link dialog, properties, menu) need a search/filter for sites with many pages.
- **Hidden / draft pages** (low priority): a flag in the page's root props that makes the page render empty (the per-menu-entry hidden flag is done).
- **Reserved prefix**: whether the router should refuse `site/…` as a navigable page (header/footer documents are normal documents).
- **Client-side navigation**: optional `navigate` (pushState, Back/Forward, unsaved-edit guard) instead of plain links.
- **Site config extras**: optional `format` version marker (no migration needed while there is no content in the wild).
- **Reference check at scale**: the rename/delete/check-links scans read every page document; add an index cache if thousands of pages make it slow. A flat page list may also need a practical limit (currently 200 rows rendered, searchable).
- **Duplicated rules**: page id rules and protected pages exist in client and server (`shared/pageIdCases.json` tests the ids; `PROTECTED_PAGES` / `PROTECTED_PAGE_IDS` must be kept in sync by hand).

### Assets

- **Sidecar editing**: edit title, alt text, description and keywords of existing assets in the asset browser (sidecar is only written on upload so far).
- **Assets, later**: deleting/renaming (needs a reference check across pages, now possible with multi-page), image/SVG editor (lazy, dev-only).

### Editing UX

- **Mobile editing (dev mode)**: priority is the production rendering on phones; editing there is secondary but should offer basic capabilities (no Docker/git on such devices, so the content server must be reachable remotely). Known problems on phone-sized screens: node controls and some editor icons overflow and cannot be used (wrap/scroll the controls, smaller gaps); when scrolling long editor content the TipTap `EditorMenu` leaves the screen (maybe keep it that way, or make it sticky inside the modal body).
- **Modal size**: the editing modal (`Modal.scss`, `max-width: 760px`, `max-height: 90vh`) should be somewhat larger on desktop; adjust later.

### Publishing and distribution

- **Showcase and documentation**: a separate content set (JSON documents, uploads) for GitHub Pages, next to the user templates. Idea: select the content directory by environment variable (`publicDir` in `vite.config.ts`); `predev`/`prebuild` currently write `public/app-mode.json`, so that would have to move too (e.g. a small Vite plugin emitting it into `dist`). The base path stays relative (`./`), which already works from a sub-directory.
- **Distribution package**: only `server.js`, `server/` and `pgd-app/dist`; decide between a script in the repository and CI.
- **Pre-rendering / `sitemap.xml`** (undecided): optional later build step, CI preferred over `server.js`; the publishing approach has to be decided first. Without it crawlers that do not run JavaScript only see the static `index.html` title and no per-page description.

### Project housekeeping

- **Licensing**: the repository is Apache-2.0 (`LICENSE`). Add SPDX identifiers (`SPDX-License-Identifier: Apache-2.0`) or the traditional boilerplate headers to all source files; consider a `NOTICE` file and a license check in lint.

## Known gaps

- The root node cannot be deleted (intentional for now); `ModeStore.loadJson` only logs fetch errors and stays in production mode.
- `server.js` binds `0.0.0.0` — only run it in trusted networks.
