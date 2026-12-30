# TODO.md — Static Page Editor (SPEd)

Open work and decisions. Architecture is in [DESIGN.md](DESIGN.md), rules in [AGENTS.md](AGENTS.md). Remove items when done; record the outcome in DESIGN.md.

After every step: `yarn lint`, `yarn build`, `yarn test` (inside the container) must pass; update DESIGN.md/AGENTS.md if behaviour changes. Server steps additionally: `(cd server && node --test)`.

## I18N / translations (in progress)

Design and decisions: [DESIGN.md](DESIGN.md), section "I18N / translations". Decided: per-page pointer (`translationBundle`), `LangSelect` node (type `langselect`), bundle = `code → pageId` object with a `.i18n` id, `save-bundle` upserts, the node is allowed anywhere (no frame-only logic), layout rules are recommendations only (no path parsing in code).

Checklist — after each step: `yarn lint`, `yarn build`, `yarn test` (inside the container), plus `(cd server && node --test)` for server steps; update DESIGN.md (remove the "not yet implemented" marker, add the server routes to the table) and AGENTS.md (layout) as items land:

- [x] Bundle id rule: `src/pages/bundleId.ts` + `server/bundleId.js` (valid pageId + `.i18n` suffix; each with tests).
- [x] Site config: `languages: [{ code, label? }]` (damaged entries dropped individually) / `defaultLanguage` (must name a kept code, else both are ignored) in `pages/siteConfig.ts` + `pages/languageNames.ts` (pure, tested), `SiteStore` exposes them via `config`; `save-site-config` accepts and validates the fields (rejects damaged entries; the resulting `defaultLanguage` must name a configured code).
- [x] `I18nStore` (composed in `RootStore`): pointer → fetch bundle (lenient) → entries; `refresh()`.
- [x] `LangSelect.tsx` + registry (`NODE_TYPES`, `registerNodeTypes.ts`): native `<select>` (used only with ≥ 2 entries naming the current page, full-reload navigation, dev hint without a set); `pageMeta.ts` sets `<html lang>` (entry code, else `defaultLanguage`, else no attribute).
- [x] Server: `save-bundle` (upsert, validate, atomic write) + `GET /api/bundles`; reference kinds `translation` (bundle entry values) and `translationBundle` (dangling pointer) in rename/delete/check-links; rewrite entry values on rename.
- [x] `ProjectProperties`: *Languages* section (code + name rows, default-language select, add/remove).
- [x] `PageProperties`: *Translations* section (add set / link existing via datalist / rows of language + `PagePicker` / save bundle + pointer / `I18nStore.refresh()`).
- [ ] Showcase: a two-language example (content set only).
- [ ] Finish: DESIGN.md marker + routes table, AGENTS.md layout, remove this section.

## Backlog

### Content and nodes

- **Video, later**: poster image, optional autoplay/loop/muted flags; videos larger than the 10 MB upload limit still have to be placed manually.
- **Document node, later**: file size/type next to the link; other types like docx, xlsx, zip are deliberately not allowed yet.
- **Styling options, remaining**: background images, panel row height, borders, more colours/steps if needed; optional free colour (`<input type="color">`) as an extra swatch (the stored value could then be a palette name or a hex value). Done: background, text colour, padding, vertical margin, vertical position (see DESIGN.md, Styling). Known limits: contrast of free colour combinations is the author's responsibility; valign only shows where the node is taller than its content (e.g. panel cells).
- **Text colour in TipTap (spans)**: separate job from node styling. Use the same palette: a small custom mark storing a palette name (class or `var(--pal-<name>)`), not the official Color extension with hex `style` values, so themes and dark mode keep working. Needs a palette button in `EditorMenu` and an `EditorAdapter` method.
- **Tabbed panel node** (new): 2..n tabs, switched by pointer click. Open points: editing UX for adding/removing/renaming/reordering tabs (like `MenuEditing`); content per tab as `cell` children (like `panel`, so the tree operations and `Container` can be reused); accessibility (`role="tablist"`/`tab`/`tabpanel`, arrow keys); mobile-first layout (scrollable or stacked tab row on phones); whether the active tab is reflected in the URL (probably not); how dev mode shows all tabs for editing. Add via the registry + `NODE_TYPES`, declare `styleOptions`; implement after the style mechanism (done) so tab colours can reuse the palette.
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

- **Showcase and documentation**: `sped-app/showcase` (selected via `VITE_PUBLIC_DIR`, deployed by `.github/workflows/showcase.yml`) needs the actual user documentation pages. `app-mode.json` is still written by `predev`/`prebuild` into the content set; a Vite plugin emitting it into `dist` would remove that.
- **Distribution package**: only `server.js`, `server/` and `sped-app/dist`; decide between a script in the repository and CI.
- **Pre-rendering / `sitemap.xml`** (undecided): optional later build step, CI preferred over `server.js`; the publishing approach has to be decided first. Without it crawlers that do not run JavaScript only see the static `index.html` title and no per-page description.

## Known gaps

- The root node cannot be deleted (intentional for now); `ModeStore.loadJson` only logs fetch errors and stays in production mode.
