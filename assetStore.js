import fs from 'node:fs/promises';
import path from 'node:path';

// Read-only view of the asset library: <contentDir>/uploads/<YYYY>/<MM>/<file>.
// Every file may have a sidecar "<name>.json" whose "filename" field names the file it describes.

export const ASSET_FOLDER = 'uploads';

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
