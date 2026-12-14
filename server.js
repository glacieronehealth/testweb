import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { MAX_UPLOAD_BYTES, listAssets, storeAsset } from './assetStore.js';

const PORT = 8080;
const PUBLIC_DIR = path.resolve('./fraenk-app/dist');
const MODE_FILE = '/app-mode.json';

// Target directory for saved page JSON files.
//   (default) / --dev        -> fraenk-app/dist
//   --component-dev          -> fraenk-app/public
//   --component-dev=<dir>    -> <dir>
function resolveContentDir(args) {
  const flag = args.find((a) => a === '--dev' || a === '--component-dev' || a.startsWith('--component-dev='));
  if (!flag || flag === '--dev') return PUBLIC_DIR;
  const dir = flag.slice('--component-dev='.length);
  return path.resolve(dir || './fraenk-app/public');
}
const CONTENT_DIR = resolveContentDir(process.argv.slice(2));
const PAGE_ID_REGEX = /^[A-Za-z0-9][A-Za-z0-9_-]*$/;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.gif': 'image/gif',
  '.avif': 'image/avif',
  '.mp4': 'video/mp4',
  '.mpeg': 'video/mpeg',
  '.pdf': 'application/pdf',
};

function safeJoin(baseDir, relPath) {
  const cleaned = decodeURIComponent(relPath).replace(/^\/+/, '');
  const resolved = path.resolve(baseDir, cleaned);
  if (resolved !== baseDir && !resolved.startsWith(baseDir + path.sep)) {
    return null;
  }
  return resolved;
}

function readBody(req, maxBytes) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;

    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(Object.assign(new Error('Payload too large'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

// Overwrites an existing page file; pageId is a logical name, never a path.
async function savePage(res, payload) {
  const { pageId, content } = payload;
  if (typeof pageId !== 'string' || !PAGE_ID_REGEX.test(pageId)) {
    return sendJson(res, 400, { error: 'Invalid pageId' });
  }
  if (!content || typeof content !== 'object' || typeof content.id !== 'string' || typeof content.type !== 'string') {
    return sendJson(res, 400, { error: 'Invalid content' });
  }
  const target = safeJoin(CONTENT_DIR, `${pageId}.json`);
  if (!target) return sendJson(res, 403, { error: 'Forbidden' });
  try {
    await fs.access(target);
  } catch {
    return sendJson(res, 404, { error: 'Unknown page' });
  }
  const tmp = `${target}.${process.pid}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(content, null, 4) + '\n', 'utf8');
  await fs.rename(tmp, target);
  return sendJson(res, 200, { ok: true, pageId });
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);

    // 1. GET <path> -> load static file from PUBLIC_DIR
    if (req.method === 'GET') {
      if (url.pathname === MODE_FILE) {
        return sendJson(res, 200, "dev");
      }
      if (url.pathname === '/api/assets') {
        return sendJson(res, 200, await listAssets(CONTENT_DIR));
      }
      const target = safeJoin(PUBLIC_DIR, url.pathname === '/' ? 'index.html' : url.pathname);
      if (!target) {
        return sendJson(res, 403, { error: 'Forbidden' });
      }

      let filePath = target;
      try {
        const st = await fs.stat(filePath);
        if (st.isDirectory()) filePath = path.join(filePath, 'index.html');
        const content = await fs.readFile(filePath);
        const ext = path.extname(filePath).toLowerCase();
        res.writeHead(200, { 'Content-Type': MIME[ext] ?? 'application/octet-stream' });
        return res.end(content);
      } catch {
        return sendJson(res, 404, { error: 'Not found' });
      }
    }

    // 2. POST JSON -> local processing depending on payload/action
    if (req.method === 'POST' && url.pathname === '/api/action') {
      const raw = await readBody(req, 1024 * 1024); // max. 1 MB
      let payload;
      try {
        payload = JSON.parse(raw.toString('utf8'));
      } catch {
        return sendJson(res, 400, { error: 'Invalid JSON' });
      }

      switch (payload.action) {
        case 'ping':
          return sendJson(res, 200, { ok: true, time: new Date().toISOString() });

        case 'save-item':
          return await savePage(res, payload);

        default:
          return sendJson(res, 400, { error: 'Unknown action' });
      }
    }

    // 3. POST file -> asset library (uploads/YYYY/MM/); metadata for the sidecar comes as query parameters
    if (req.method === 'POST' && url.pathname === '/api/upload') {
      const q = url.searchParams;
      const meta = {
        title: q.get('title') ?? undefined,
        alt: q.get('alt') ?? undefined,
        description: q.get('description') ?? undefined,
        keywords: q.get('keywords')?.split(','),
      };
      const data = await readBody(req, MAX_UPLOAD_BYTES);
      const asset = await storeAsset(CONTENT_DIR, { name: q.get('name') ?? '', data, meta });
      return sendJson(res, 201, asset);
    }

    sendJson(res, 404, { error: 'Endpoint not found' });
  } catch (err) {
    if (err.status === 413) {
      return sendJson(res, 413, { error: 'Request body too large' });
    }
    if (err.code === 'EINVAL') {
      return sendJson(res, 400, { error: err.message });
    }
    if (err.code === 'EEXIST') {
      return sendJson(res, 409, { error: 'File already exists' });
    }
    sendJson(res, 500, { error: 'Internal server error' });
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Listening on http://0.0.0.0:${PORT}`);
});
