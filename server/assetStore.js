/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import fs from 'node:fs/promises';
import path from 'node:path';

// Read-only view of the asset library: <contentDir>/uploads/<YYYY>/<MM>/<file>.
// Every file may have a sidecar "<name>.json" whose "filename" field names the file it describes.

export const ASSET_FOLDER = 'uploads';
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

// Allow-list of file types; extend here to support more.
const KINDS = {
  '.jpg': 'image',
  '.jpeg': 'image',
  '.png': 'image',
  '.webp': 'image',
  '.gif': 'image',
  '.avif': 'image',
  '.svg': 'image',
  '.mp4': 'video',
  '.mpeg': 'video',
  '.webm': 'video',
  '.pdf': 'document',
};

const YEAR_REGEX = /^\d{4}$/;
const MONTH_REGEX = /^(0[1-9]|1[0-2])$/;

export function kindOf(filename) {
  return KINDS[path.extname(filename).toLowerCase()] ?? null;
}

function text(value) {
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : undefined;
}

// Keeps only the known sidecar fields, with the expected types.
export function normalizeMeta(raw) {
  if (!raw || typeof raw !== 'object') return {};
  const keywords = Array.isArray(raw.keywords)
    ? raw.keywords.filter((k) => typeof k === 'string' && k.trim() !== '').map((k) => k.trim())
    : undefined;
  return {
    title: text(raw.title),
    alt: text(raw.alt),
    description: text(raw.description),
    keywords: keywords?.length ? keywords : undefined,
  };
}

async function readDirNames(dir, accept) {
  try {
    const entries = await fs.readdir(dir, { withFileTypes: true });
    return entries.filter(accept).map((e) => e.name);
  } catch {
    return [];
  }
}

async function readSidecars(dir, names) {
  const byFilename = new Map();
  for (const name of names.filter((n) => n.toLowerCase().endsWith('.json'))) {
    try {
      const data = JSON.parse(await fs.readFile(path.join(dir, name), 'utf8'));
      if (typeof data?.filename === 'string') byFilename.set(data.filename, normalizeMeta(data));
    } catch {
      // A broken sidecar must not hide the other assets.
    }
  }
  return byFilename;
}

// Newest folders first, then by filename.
export async function listAssets(contentDir) {
  const root = path.join(contentDir, ASSET_FOLDER);
  const assets = [];
  const years = (await readDirNames(root, (e) => e.isDirectory() && YEAR_REGEX.test(e.name))).sort().reverse();
  for (const year of years) {
    const months = (await readDirNames(path.join(root, year), (e) => e.isDirectory() && MONTH_REGEX.test(e.name)))
      .sort()
      .reverse();
    for (const month of months) {
      const dir = path.join(root, year, month);
      const names = await readDirNames(dir, (e) => e.isFile());
      const sidecars = await readSidecars(dir, names);
      for (const filename of names.sort()) {
        const kind = kindOf(filename);
        if (!kind) continue;
        assets.push({
          path: `${ASSET_FOLDER}/${year}/${month}/${filename}`,
          filename,
          kind,
          year,
          month,
          ...sidecars.get(filename),
        });
      }
    }
  }
  return assets;
}

const MAX_STEM_LENGTH = 100;

// Reduces a client-provided name to a safe "<stem>.<ext>" or returns null if nothing usable remains
// or the type is not allowed. The content is trusted (see AGENTS.md), but the name must never leave its folder.
export function sanitizeFilename(rawName) {
  const base = path.basename(String(rawName).replaceAll('\\', '/'));
  const ext = path.extname(base).toLowerCase();
  if (!kindOf(base)) return null;
  const stem = base
    .slice(0, base.length - ext.length)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9._-]+/g, '-')
    .replace(/^[.-]+|[.-]+$/g, '')
    .slice(0, MAX_STEM_LENGTH);
  return stem ? `${stem}${ext}` : null;
}

// UTC, so every editor ends up in the same folder regardless of their time zone.
export function folderFor(date) {
  return {
    year: String(date.getUTCFullYear()).padStart(4, '0'),
    month: String(date.getUTCMonth() + 1).padStart(2, '0'),
  };
}

function exists(file) {
  return fs.access(file).then(() => true, () => false);
}

// Stores the file and its sidecar in the folder of `now`. Never overwrites: throws an error with
// code 'EEXIST' if the file or its sidecar exists, and 'EINVAL' for an unusable or disallowed name.
export async function storeAsset(contentDir, { name, data, meta = {}, now = new Date() }) {
  const filename = sanitizeFilename(name);
  if (!filename) throw Object.assign(new Error('Invalid or unsupported filename'), { code: 'EINVAL' });
  const { year, month } = folderFor(now);
  const dir = path.join(contentDir, ASSET_FOLDER, year, month);
  const file = path.join(dir, filename);
  const sidecar = path.join(dir, `${path.basename(filename, path.extname(filename))}.json`);

  await fs.mkdir(dir, { recursive: true });
  if (await exists(sidecar)) throw Object.assign(new Error('Sidecar already exists'), { code: 'EEXIST' });
  await fs.writeFile(file, data, { flag: 'wx' });
  const cleaned = normalizeMeta(meta);
  try {
    await fs.writeFile(sidecar, JSON.stringify({ filename, ...cleaned }, null, 2) + '\n', { flag: 'wx' });
  } catch (err) {
    await fs.rm(file, { force: true });
    throw err;
  }
  return {
    path: `${ASSET_FOLDER}/${year}/${month}/${filename}`,
    filename,
    kind: kindOf(filename),
    year,
    month,
    ...cleaned,
  };
}
