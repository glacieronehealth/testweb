/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { isValidPageId } from './pageId.js';
import { isValidBundleId } from './bundleId.js';
import {
  collectBundleTargets,
  collectPageTargets,
  effectiveSiteConfig,
  findBundleReferences,
  findPageReferences,
  findSiteReferences,
  rewriteBundleReferences,
  rewritePageReferences,
  rewriteSiteReferences,
} from './pageReferences.js';
// pageStore.js and bundleStore.js import each other, but only use the other's exports
// inside function bodies, so the circular import is harmless.
import { bundleFile, listBundles } from './bundleStore.js';

// Page management on the content directory: list, create, rename, delete.
// Every page is `<id>.json`; the site config is `sped.json`. Changes touching several files are
// applied all-or-nothing (see applyChanges).

export const SITE_FILE = 'sped.json';

// The standard header and footer documents keep their ids, whatever the site config says.
export const PROTECTED_PAGES = ['site/default_header', 'site/default_footer'];

export class PageStoreError extends Error {
  constructor(status, message, extra = {}) {
    super(message);
    this.status = status;
    this.extra = extra;
  }
}

const isNode = (doc) => typeof doc?.id === 'string' && typeof doc.type === 'string';

function pageFile(contentDir, pageId) {
  return path.join(contentDir, `${pageId}.json`);
}

async function readJson(file) {
  try {
    return JSON.parse(await fs.readFile(file, 'utf8'));
  } catch (err) {
    if (err.code === 'ENOENT') return undefined;
    return null; // exists but is not valid JSON
  }
}

const serialize = (doc) => `${JSON.stringify(doc, null, 4)}\n`;

// Ids of all `.json` files below the directory (relative, without the extension), in walk order.
// Shared by listPages and listBundles; the callers filter by their id rules.
export async function listJsonFiles(dir, prefix = '', found = []) {
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      if (isValidPageId(rel)) await listJsonFiles(path.join(dir, entry.name), rel, found);
    } else if (entry.isFile() && entry.name.endsWith('.json')) {
      found.push(rel.slice(0, -'.json'.length));
    }
  }
  return found;
}

// Ids of all page documents (valid id, content is a node), sorted.
export async function listPages(contentDir) {
  const candidates = await listJsonFiles(contentDir);
  const pages = [];
  for (const id of candidates.filter(isValidPageId)) {
    if (isNode(await readJson(pageFile(contentDir, id)))) pages.push(id);
  }
  return pages.sort();
}

async function readSiteConfig(contentDir) {
  const config = await readJson(path.join(contentDir, SITE_FILE));
  if (config === null) throw new PageStoreError(409, `${SITE_FILE} is damaged; fix it first`);
  return config;
}

// Everything that refers to the page: [{ source: 'sped.json' | pageId | bundleId, kind, label? }].
export async function findReferences(contentDir, pageId) {
  const references = [];
  const config = await readSiteConfig(contentDir);
  for (const ref of findSiteReferences(config, pageId)) references.push({ source: SITE_FILE, ...ref });
  for (const id of await listPages(contentDir)) {
    const doc = await readJson(pageFile(contentDir, id));
    for (const ref of findPageReferences(doc, pageId)) references.push({ source: id, ...ref });
  }
  for (const id of await listBundles(contentDir)) {
    for (const ref of findBundleReferences(await readJson(bundleFile(contentDir, id)), pageId)) {
      references.push({ source: id, ...ref });
    }
  }
  return references;
}

// References to pages that do not exist: [{ source, kind, label?, target }]. Covers the site config,
// page frames, menus, text links, bundle entries (kind `translation`), and page pointers to
// bundles that do not exist (kind `translationBundle`).
export async function findBrokenReferences(contentDir) {
  const pages = await listPages(contentDir);
  const bundles = await listBundles(contentDir);
  const existing = new Set(pages);
  const existingBundles = new Set(bundles);
  const broken = [];
  const site = effectiveSiteConfig(await readSiteConfig(contentDir));
  for (const [kind, target] of Object.entries(site)) {
    if (!existing.has(target)) broken.push({ source: SITE_FILE, kind, target });
  }
  for (const id of pages) {
    const doc = await readJson(pageFile(contentDir, id));
    for (const ref of collectPageTargets(doc)) {
      if (!existing.has(ref.target)) broken.push({ source: id, ...ref });
    }
    const pointer = doc?.props?.translationBundle;
    if (typeof pointer === 'string' && isValidBundleId(pointer) && !existingBundles.has(pointer)) {
      broken.push({ source: id, kind: 'translationBundle', target: pointer });
    }
  }
  for (const id of bundles) {
    for (const ref of collectBundleTargets(await readJson(bundleFile(contentDir, id)))) {
      if (!existing.has(ref.target)) broken.push({ source: id, ...ref });
    }
  }
  return broken;
}

// Writes all files to temp files first, then moves them into place. If anything fails the
// previous state is restored. A change is { file, content } (content null = delete the file).
async function applyChanges(changes) {
  const done = [];
  const tmps = [];
  try {
    for (const change of changes) {
      if (change.content === null) continue;
      await fs.mkdir(path.dirname(change.file), { recursive: true });
      const tmp = `${change.file}.${process.pid}.tmp`;
      tmps.push(tmp);
      await fs.writeFile(tmp, change.content, { encoding: 'utf8', flag: 'wx' });
    }
    for (const change of changes) {
      let before = null;
      try {
        before = await fs.readFile(change.file, 'utf8');
      } catch (err) {
        if (err.code !== 'ENOENT') throw err;
      }
      done.push({ file: change.file, before });
      if (change.content === null) await fs.unlink(change.file);
      else await fs.rename(`${change.file}.${process.pid}.tmp`, change.file);
    }
  } catch (err) {
    for (const { file, before } of done.reverse()) {
      if (before === null) await fs.rm(file, { force: true });
      else await fs.writeFile(file, before, 'utf8');
    }
    for (const tmp of tmps) await fs.rm(tmp, { force: true });
    throw err;
  }
}

// Removes the page's now-empty folders (never the content directory itself).
async function pruneEmptyFolders(contentDir, pageId) {
  const segments = pageId.split('/').slice(0, -1);
  while (segments.length > 0) {
    try {
      await fs.rmdir(path.join(contentDir, ...segments));
    } catch {
      return;
    }
    segments.pop();
  }
}

function requireValidId(pageId) {
  if (!isValidPageId(pageId)) throw new PageStoreError(400, 'Invalid pageId');
}

async function requireExists(contentDir, pageId) {
  if (!isNode(await readJson(pageFile(contentDir, pageId)))) throw new PageStoreError(404, 'Unknown page');
}

export async function createPage(contentDir, pageId) {
  requireValidId(pageId);
  if ((await readJson(pageFile(contentDir, pageId))) !== undefined) {
    throw new PageStoreError(409, 'Page already exists');
  }
  const doc = { id: randomUUID(), type: 'section', children: [] };
  await applyChanges([{ file: pageFile(contentDir, pageId), content: serialize(doc) }]);
}

// Referenced pages need `confirm`; without it the references are reported (HTTP 409).
function checkConfirmed(references, confirm) {
  if (references.length > 0 && confirm !== true) {
    throw new PageStoreError(409, 'Page is referenced', { references });
  }
}

function requireNotProtected(pageId) {
  if (PROTECTED_PAGES.includes(pageId)) throw new PageStoreError(409, 'This page cannot be renamed or deleted');
}

export async function deletePage(contentDir, pageId, { confirm = false } = {}) {
  requireValidId(pageId);
  requireNotProtected(pageId);
  await requireExists(contentDir, pageId);
  const references = await findReferences(contentDir, pageId);
  const site = effectiveSiteConfig(await readSiteConfig(contentDir));
  if (Object.values(site).includes(pageId)) {
    throw new PageStoreError(409, 'The site config uses this page; change sped.json first', { references });
  }
  checkConfirmed(references, confirm);
  await applyChanges([{ file: pageFile(contentDir, pageId), content: null }]);
  await pruneEmptyFolders(contentDir, pageId);
}

export async function renamePage(contentDir, pageId, newPageId, { confirm = false } = {}) {
  requireValidId(pageId);
  requireValidId(newPageId);
  requireNotProtected(pageId);
  if (pageId === newPageId) throw new PageStoreError(400, 'The new id equals the old one');
  await requireExists(contentDir, pageId);
  if ((await readJson(pageFile(contentDir, newPageId))) !== undefined) {
    throw new PageStoreError(409, 'Target page already exists');
  }
  const references = await findReferences(contentDir, pageId);
  checkConfirmed(references, confirm);

  const changes = [];
  const moved = rewritePageReferences(await readJson(pageFile(contentDir, pageId)), pageId, newPageId);
  changes.push({ file: pageFile(contentDir, newPageId), content: serialize(moved) });
  changes.push({ file: pageFile(contentDir, pageId), content: null });
  for (const id of new Set(references.map((r) => r.source))) {
    if (id === SITE_FILE) {
      const config = rewriteSiteReferences(await readSiteConfig(contentDir), pageId, newPageId);
      changes.push({ file: path.join(contentDir, SITE_FILE), content: serialize(config) });
    } else if (id !== pageId && isValidBundleId(id)) {
      // Translation bundles: the entry values are rewritten, entry order is kept.
      const doc = rewriteBundleReferences(await readJson(bundleFile(contentDir, id)), pageId, newPageId);
      changes.push({ file: bundleFile(contentDir, id), content: serialize(doc) });
    } else if (id !== pageId) {
      const doc = rewritePageReferences(await readJson(pageFile(contentDir, id)), pageId, newPageId);
      changes.push({ file: pageFile(contentDir, id), content: serialize(doc) });
    }
  }
  await applyChanges(changes);
  await pruneEmptyFolders(contentDir, pageId);
}

const SITE_PAGE_FIELDS = ['home', 'defaultHeader', 'defaultFooter'];
// Texts shown in the browser tab and to search engines; may be empty (= not set).
const SITE_TEXT_FIELDS = { title: 200, description: 500 };
const SINGLE_LINE = /[\u0000-\u001f\u007f]/;
// A language entry: non-empty single-line code, optional non-empty single-line label (mirrors the client's parsing).
function validLanguage(value) {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  if (typeof value.code !== 'string' || value.code.length === 0 || SINGLE_LINE.test(value.code)) return false;
  if ('label' in value && (typeof value.label !== 'string' || value.label.length === 0 || SINGLE_LINE.test(value.label))) return false;
  return true;
}

// Sets the given site config fields (all must name existing pages); other fields of the file are kept.
// `defaultLanguage` must name one of the languages configured in the result (the file's fields plus the
// patch), or be empty to unset it (like `title` and `description`).
export async function saveSiteConfig(contentDir, fields) {
  if (typeof fields !== 'object' || fields === null || Array.isArray(fields)) {
    throw new PageStoreError(400, 'Invalid site config');
  }
  const patch = {};
  for (const [key, maxLength] of Object.entries(SITE_TEXT_FIELDS)) {
    if (!(key in fields)) continue;
    const value = fields[key];
    // Single-line text of bounded length
    if (typeof value !== 'string' || value.length > maxLength || SINGLE_LINE.test(value)) {
      throw new PageStoreError(400, `Invalid site ${key}`);
    }
    patch[key] = value.trim();
  }
  if ('languages' in fields) {
    if (!Array.isArray(fields.languages) || !fields.languages.every(validLanguage)) {
      throw new PageStoreError(400, 'Invalid site languages');
    }
    patch.languages = fields.languages;
  }
  if ('defaultLanguage' in fields) {
    if (typeof fields.defaultLanguage !== 'string' || SINGLE_LINE.test(fields.defaultLanguage)) {
      throw new PageStoreError(400, 'Invalid site defaultLanguage');
    }
    // Empty = unset (like `title` and `description`); the field is removed from the file below.
    if (fields.defaultLanguage.trim()) patch.defaultLanguage = fields.defaultLanguage.trim();
  }
  for (const key of SITE_PAGE_FIELDS) {
    if (!(key in fields)) continue;
    requireValidId(fields[key]);
    await requireExists(contentDir, fields[key]);
    patch[key] = fields[key];
  }
  const current = await readSiteConfig(contentDir);
  const config = { ...(typeof current === 'object' && current !== null && !Array.isArray(current) ? current : {}), ...patch };
  if ('defaultLanguage' in fields && patch.defaultLanguage === undefined) delete config.defaultLanguage;
  const codes = Array.isArray(config.languages) ? config.languages.filter(validLanguage).map((lang) => lang.code) : [];
  if (typeof config.defaultLanguage === 'string' && config.defaultLanguage && !codes.includes(config.defaultLanguage)) {
    throw new PageStoreError(400, 'Invalid site defaultLanguage');
  }
  await applyChanges([{ file: path.join(contentDir, SITE_FILE), content: serialize(config) }]);
}
