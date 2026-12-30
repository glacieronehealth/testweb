/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { isValidBundleId } from './bundleId.js';
import { isValidPageId } from './pageId.js';
import { PageStoreError, listJsonFiles } from './pageStore.js';
// pageStore.js and bundleStore.js import each other, but only use the other's exports
// inside function bodies, so the circular import is harmless.

// Translation bundles on the content directory: `<bundleId>.json`, a `code → pageId` object.
// Bundles are metadata: one action creates or overwrites (git is the undo), so saveBundle
// never refuses an existing file. The page ids in the entries are not checked for existence.

export function bundleFile(contentDir, bundleId) {
  return path.join(contentDir, `${bundleId}.json`);
}

// Ids of all translation bundle documents (valid bundleId), sorted.
export async function listBundles(contentDir) {
  return (await listJsonFiles(contentDir)).filter(isValidBundleId).sort();
}

// Creates or overwrites the bundle atomically (temp file, then rename).
export async function saveBundle(contentDir, bundleId, content) {
  if (!isValidBundleId(bundleId)) throw new PageStoreError(400, 'Invalid bundleId');
  if (typeof content !== 'object' || content === null || Array.isArray(content)) {
    throw new PageStoreError(400, 'Invalid bundle content');
  }
  for (const [code, pageId] of Object.entries(content)) {
    if (code === '' || !isValidPageId(pageId)) throw new PageStoreError(400, 'Invalid bundle entry');
  }
  const file = bundleFile(contentDir, bundleId);
  await fs.mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  try {
    await fs.writeFile(tmp, `${JSON.stringify(content, null, 4)}\n`, 'utf8');
    await fs.rename(tmp, file);
  } catch (err) {
    await fs.rm(tmp, { force: true });
    throw err;
  }
}
