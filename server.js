/*
 * SPDX-License-Identifier: Apache-2.0
 * SPDX-FileCopyrightText: 2026 Leibniz-Institut f. Pflanzenbiochemie
 *
 * Static Page Editor
 * Browser based management of static web pages.
 */
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { MAX_UPLOAD_BYTES, listAssets, storeAsset } from './server/assetStore.js';
import { isValidPageId } from './server/pageId.js';
import { PageStoreError, createPage, deletePage, findBrokenReferences, findReferences, listPages, renamePage, saveSiteConfig } from './server/pageStore.js';
import { listBundles, saveBundle } from './server/bundleStore.js';

var CONTENT_DIR = path.resolve('./sped-app/dist');
var HOST = 'localhost';
var PORT = 8080;
var SITE_DIR = path.resolve('./sped-app/dist');
const MODE_FILE = '/app-mode.json';

function printHelp() {
    console.log("Server program to create and modify static web pages.\n\n"
        + "Usage: server.js [OPTIONS]\n\n"
        + "OPTIONS\n"
        + "  --content=DIR\n"
        + "    Read and write content data from / to the given directory DIR.\n"
        + "    Use this to update the project documentation or templates during\n"
        + "    component development. Defaults to './sped-app/dist'.\n\n"
        + "  --help\n"
        + "    Print this help text\n\n"
        + "  --host\n"
        + "    Listen on global address (0.0.0.0) instead of localhost.\n\n"
        + "  --port=PORT\n"
        + "    Listen on given port.\n\n"
        + "  --site=DIR\n"
        + "    Serve content (assets, components, etc.) from given directory DIR.\n"
        + "    Defaults to './sped-app/dist'. Specify DIR relative to the repository root!\n\n\n"
        + "COPYRIGHT\n\n"
        + "   Copyright (c) 2026 Leibniz Institut of Plant Biochemistry (IPB)\n\n"
        + "   Licensed under the Apache License, Version 2.0 (the \"License\");\n"
        + "   you may not use this file except in compliance with the License.\n"
        + "   You may obtain a copy of the License at\n\n"
        + "       http://www.apache.org/licenses/LICENSE-2.0\n\n"
        + "   Unless required by applicable law or agreed to in writing, software\n"
        + "   distributed under the License is distributed on an \"AS IS\" BASIS,\n"
        + "   WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.\n"
        + "   See the License for the specific language governing permissions and\n"
        + "   limitations under the License.\n"
    );
}

function parseArgs(args) {
    args.forEach(arg => {
        var p;
        switch(arg.split('=')[0]) {
            case '--content' :
                p=arg.split('=').slice(1).join('=');
                CONTENT_DIR=path.resolve(p);
                break;
            case '--help' :
                printHelp();
                process.exit(0);
            case '--host' : 
                HOST='0.0.0.0';
                break;
            case '--port' :
                PORT=parseInt(arg.split('=')[1]) || 0;
                if ((PORT < 1025) || (PORT > 65535)) {
                    console.log("Invalid port number");
                    process.exit(1);
                }
                break;
            case '--site' :
                p=arg.split('=').slice(1).join('=');
                SITE_DIR=path.resolve(p);
                break;
            default: 
                console.log("Unrecognized commandline switch. Use '--help' for help.");
                process.exit(1);
        }
    });
}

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
  '.webm': 'video/webm',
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

// Overwrites an existing page file; pageId is a validated relative path without extension.
async function savePage(res, payload) {
  const { pageId, content } = payload;
  if (!isValidPageId(pageId)) {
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

    // 1. GET <path> -> load static file from SITE_DIR
    if (req.method === 'GET') {
      if (url.pathname === MODE_FILE) {
        return sendJson(res, 200, "dev");
      }
      if (url.pathname === '/api/pages') {
        return sendJson(res, 200, await listPages(CONTENT_DIR));
      }
      if (url.pathname === '/api/bundles') {
        return sendJson(res, 200, await listBundles(CONTENT_DIR));
      }
      if (url.pathname === '/api/assets') {
        return sendJson(res, 200, await listAssets(CONTENT_DIR));
      }
      const target = safeJoin(SITE_DIR, url.pathname === '/' ? 'index.html' : url.pathname);
      if (!target) {
        return sendJson(res, 403, { error: 'Forbidden' });
      }

      let filePath = target;
      try {
        const st = await fs.stat(filePath);
        if (st.isDirectory()) filePath = path.join(filePath, 'index.html');
        const content = await fs.readFile(filePath);
        const ext = path.extname(filePath).toLowerCase();
        const headers = { 'Content-Type': MIME[ext] ?? 'application/octet-stream', 'Accept-Ranges': 'bytes' };
        // Single byte range only: browsers (Safari in particular) need it to play and seek videos.
        const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range ?? '');
        if (range && (range[1] || range[2])) {
          const size = content.length;
          const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
          const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
          if (start > end || start >= size) {
            res.writeHead(416, { 'Content-Range': `bytes */${size}` });
            return res.end();
          }
          res.writeHead(206, { ...headers, 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': end - start + 1 });
          return res.end(content.subarray(start, end + 1));
        }
        res.writeHead(200, headers);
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

        // Page management. Rename and delete of referenced pages need `confirm: true`;
        // otherwise they answer 409 with the list of references.
        case 'page-references':
          if (!isValidPageId(payload.pageId)) return sendJson(res, 400, { error: 'Invalid pageId' });
          return sendJson(res, 200, { references: await findReferences(CONTENT_DIR, payload.pageId) });

        case 'check-links':
          return sendJson(res, 200, { broken: await findBrokenReferences(CONTENT_DIR) });

        case 'create-page':
          await createPage(CONTENT_DIR, payload.pageId);
          return sendJson(res, 201, { ok: true, pageId: payload.pageId });

        case 'rename-page':
          await renamePage(CONTENT_DIR, payload.pageId, payload.newPageId, { confirm: payload.confirm === true });
          return sendJson(res, 200, { ok: true, pageId: payload.newPageId });

        case 'delete-page':
          await deletePage(CONTENT_DIR, payload.pageId, { confirm: payload.confirm === true });
          return sendJson(res, 200, { ok: true });

        case 'save-site-config':
          await saveSiteConfig(CONTENT_DIR, payload.config);
          return sendJson(res, 200, { ok: true });

        case 'save-bundle':
          await saveBundle(CONTENT_DIR, payload.bundleId, payload.content);
          return sendJson(res, 200, { ok: true });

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
    if (err instanceof PageStoreError) {
      return sendJson(res, err.status, { error: err.message, ...err.extra });
    }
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

parseArgs(process.argv.slice(2));

server.listen(PORT, HOST, () => {
  console.log(`Listening on http://${HOST}:${PORT}`);
});
