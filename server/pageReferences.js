import { isValidPageId } from './pageId.js';

// Where pages are referenced, and rewriting those references. Pure functions on parsed JSON.
// Only structured fields count (exact matches, nothing is guessed):
//   - site config (`pgd.json`): home, defaultHeader, defaultFooter (absent = the default applies)
//   - page root props: headerId, footerId
//   - menu nodes: props.items[].target (nested through items[].items)

export const SITE_DEFAULTS = {
  home: 'main',
  defaultHeader: 'site/default_header',
  defaultFooter: 'site/default_footer',
};

const SITE_FIELDS = Object.keys(SITE_DEFAULTS);
const FRAME_FIELDS = ['headerId', 'footerId'];

function isObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

// The page ids the site config effectively uses, with defaults filled in.
export function effectiveSiteConfig(config) {
  const raw = isObject(config) ? config : {};
  return Object.fromEntries(
    SITE_FIELDS.map((key) => [key, isValidPageId(raw[key]) ? raw[key] : SITE_DEFAULTS[key]]),
  );
}

function menuItems(node) {
  return node.type === 'menu' && Array.isArray(node.props?.items) ? node.props.items : [];
}

function forEachMenuItem(items, visit) {
  for (const item of items) {
    if (!isObject(item)) continue;
    visit(item);
    if (Array.isArray(item.items)) forEachMenuItem(item.items, visit);
  }
}

function forEachNode(node, visit) {
  if (!isObject(node)) return;
  visit(node);
  if (Array.isArray(node.children)) node.children.forEach((child) => { forEachNode(child, visit); });
}

// All references to `pageId` in a page document: [{ kind, label? }].
export function findPageReferences(doc, pageId) {
  const found = [];
  if (isObject(doc)) {
    for (const field of FRAME_FIELDS) {
      if (doc.props?.[field] === pageId) found.push({ kind: field });
    }
  }
  forEachNode(doc, (node) => {
    forEachMenuItem(menuItems(node), (item) => {
      if (item.target === pageId) found.push({ kind: 'menu', label: String(item.label ?? '') });
    });
  });
  return found;
}

// References in the site config: [{ kind: 'home' | 'defaultHeader' | 'defaultFooter' }].
export function findSiteReferences(config, pageId) {
  const effective = effectiveSiteConfig(config);
  return SITE_FIELDS.filter((key) => effective[key] === pageId).map((kind) => ({ kind }));
}

// Copy of the page document with every reference to `from` pointing to `to`.
export function rewritePageReferences(doc, from, to) {
  const copy = structuredClone(doc);
  for (const field of FRAME_FIELDS) {
    if (copy.props?.[field] === from) copy.props[field] = to;
  }
  forEachNode(copy, (node) => {
    forEachMenuItem(menuItems(node), (item) => {
      if (item.target === from) item.target = to;
    });
  });
  return copy;
}

// Copy of the site config; fields that used `from` (also by default) now state `to` explicitly.
export function rewriteSiteReferences(config, from, to) {
  const copy = isObject(config) ? structuredClone(config) : {};
  for (const { kind } of findSiteReferences(config, from)) copy[kind] = to;
  return copy;
}
