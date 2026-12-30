/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import { isValidPageId } from './pageId.js';
import { pageLinkTargets, rewritePageLinks } from './htmlLinks.js';

// Where pages are referenced, and rewriting those references. Pure functions on parsed JSON.
// Only structured fields count (exact matches, nothing is guessed):
//   - site config (`sped.json`): home, defaultHeader, defaultFooter (absent = the default applies)
//   - page root props: headerId, footerId
//   - menu nodes: props.items[].target (nested through items[].items)
//   - text nodes: page links `<a href="?page=<id>">` in props.value (see htmlLinks.js)
//   - translation bundles (code → pageId): the entry values (see "I18N / translations" in DESIGN.md)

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

// Every page a page document refers to: [{ kind, target, label? }] (targets may be invalid or missing).
export function collectPageTargets(doc) {
  const found = [];
  if (isObject(doc)) {
    for (const field of FRAME_FIELDS) {
      if (typeof doc.props?.[field] === 'string') found.push({ kind: field, target: doc.props[field] });
    }
  }
  forEachNode(doc, (node) => {
    forEachMenuItem(menuItems(node), (item) => {
      if (typeof item.target === 'string') found.push({ kind: 'menu', label: String(item.label ?? ''), target: item.target });
    });
    if (node.type === 'text' && typeof node.props?.value === 'string') {
      for (const target of pageLinkTargets(node.props.value)) found.push({ kind: 'link', target });
    }
  });
  return found;
}

// All references to `pageId` in a page document: [{ kind, label? }].
export function findPageReferences(doc, pageId) {
  return collectPageTargets(doc)
    .filter((ref) => ref.target === pageId)
    .map(({ target: _target, ...ref }) => ref);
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
    if (node.type === 'text' && typeof node.props?.value === 'string') {
      node.props.value = rewritePageLinks(node.props.value, from, to);
    }
  });
  return copy;
}

// Copy of the site config; fields that used `from` (also by default) now state `to` explicitly.
export function rewriteSiteReferences(config, from, to) {
  const copy = isObject(config) ? structuredClone(config) : {};
  for (const { kind } of findSiteReferences(config, from)) copy[kind] = to;
  return copy;
}

// Translation bundles: `code → pageId` objects; the entry values are references of kind `translation`.

// Every page a bundle refers to: [{ kind: 'translation', label: <code>, target }].
export function collectBundleTargets(bundleDoc) {
  const found = [];
  if (isObject(bundleDoc)) {
    for (const [code, target] of Object.entries(bundleDoc)) {
      if (typeof target === 'string') found.push({ kind: 'translation', label: code, target });
    }
  }
  return found;
}

// All references to `pageId` in a bundle: [{ kind: 'translation', label: <code> }].
export function findBundleReferences(bundleDoc, pageId) {
  return collectBundleTargets(bundleDoc)
    .filter((ref) => ref.target === pageId)
    .map(({ target: _target, ...ref }) => ref);
}

// Copy of the bundle with every reference to `from` pointing to `to`; entry order is kept.
export function rewriteBundleReferences(bundleDoc, from, to) {
  if (!isObject(bundleDoc)) return bundleDoc;
  const copy = {};
  for (const [code, target] of Object.entries(bundleDoc)) {
    copy[code] = target === from ? to : target;
  }
  return copy;
}
