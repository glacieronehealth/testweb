# TODO.md — Static Page Doctor (PgD)

Open work and decisions. Architecture is in [DESIGN.md](DESIGN.md), rules in [AGENTS.md](AGENTS.md). Remove items when done; record the outcome in DESIGN.md.

After every step: `yarn lint`, `yarn build`, `yarn test` (inside the container) must pass; update DESIGN.md/AGENTS.md if behaviour changes.

## Current plan (cleanup before new features)

1. [x] **Docs split**: `DESIGN.md` (architecture) and `TODO.md` (open work); `AGENTS.md` keeps only rules.
2. [ ] **Control icon background**: semi-transparent white background (CSS variable, e.g. `--control-bg`, ~`rgba(255,255,255,.75)`), radius, thin border/shadow, min 40px touch size, visible focus ring. Single place: `controls.scss` / `ControlButton` (covers AddNode, edit, save, cancel, move, delete).
3. [ ] **Footer in normal flow**: remove `position: fixed` in `Footer.scss` and compensating padding; `Page` becomes a flex column with `min-height: 100dvh`. Fixes the hidden '+' (`AddNode`) of long pages.
4. [ ] **Favicon and title**: user provides `pgd-app/public/favicon.svg` (replaces the Vite default); use a relative `href` in `index.html` (subpath hosting, e.g. GitHub Pages); set a real `<title>` (currently `pgd-app`); optional `favicon.ico` / `apple-touch-icon.png`. Remove unused Vite leftovers (`src/assets/vite.svg`, `react.svg`, `hero.png`) if unreferenced.
5. [ ] **Modal editing** (design: see "Planned: modal editing" in DESIGN.md):
   - [ ] Shared `Modal` component (portal, focus trap, Escape = Cancel, scroll lock, modal stack, full screen on mobile).
   - [ ] Text editor (`TextEditing`) in the modal — decided: immediately.
   - [ ] Image editor and `AssetBrowser` in the modal (nested: browser on top of the image editor).
   - [ ] Decide for panel editing (inline vs. modal with visible live preview).
   - [ ] Dirty-state handling for backdrop click.
   - [ ] Unit tests for the pure logic (e.g. modal stack); keep editors lazy-loaded.
6. [ ] **PDF placeholder in the asset browser**: user provides `pgd-app/src/assets/pdf-placeholder.svg` (generic, no trademarked artwork, `viewBox`, no fixed size); show it for the `document` kind in `AssetBrowser` (render via `<img>`).

## Backlog

- **Styling options** (per node, stored in `props`, mobile-first): backgrounds of sections/containers, panels and text; text colour; vertical text position (top / centre / bottom); panel row height; more to be collected. Needs a design for how props map to CSS (e.g. a shared style editor and CSS variables) without hardcoding in components.
- **Indent action**: no situation found where `indent` is usable; kept for now, re-evaluate whether it makes sense (or under which rules it should apply).
- **Sidecar editing**: edit title, alt text, description and keywords of existing assets in the asset browser (sidecar is only written on upload so far).
- **Video node**: render mp4/mpeg assets (kind `video`) in production, with a selector limited to videos. Larger files than the 10 MB upload limit still have to be placed manually.
- **PDF / document node**: offer PDFs for download via links, with a generic (non-trademarked) icon (see step 6); see the `document` kind. Other types like docx, xlsx, zip are deliberately not allowed yet.
- **Assets, later**: deleting/renaming (needs a reference check across pages), image/SVG editor (lazy, dev-only).

## Known gaps

- **Panels**: no moving of nodes between cells other than indent/outdent, no per-row ratios, no content types besides text/section/panel yet (images, video planned). Drag and drop for moving nodes is a possible later addition (the store operations stay the same).
- **Multi-page**: folder structures, routing, menus, per-page content — planned; interfaces and mechanisms are not designed yet.
- **Node type** `list` has no component yet (not offered in the add picker). A newly added text node does not enter edit mode automatically (will matter for modal editing: consider opening the modal on add).
- Minor: the root node cannot be deleted (intentional for now); `ModeStore.loadJson` only logs fetch errors and stays in production mode.
- `server.js` binds `0.0.0.0` — only run it in trusted networks.
