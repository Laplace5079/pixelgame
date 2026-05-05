// Tiny zero-dependency static server + save endpoint for the editor.
//
// GET  /<path>                 -> serve file from project root
// POST /api/save/<rel-path>    -> write JSON body to assets/<rel-path>
//                                 (path must stay under assets/, .json only)
//
// Run: node server.js   then open http://localhost:8080
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { extname, join, normalize, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('.', import.meta.url)));
const ASSETS_ROOT = resolve(ROOT, 'assets');
const PORT = process.env.PORT ? Number(process.env.PORT) : 8080;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js':   'text/javascript; charset=utf-8',
  '.mjs':  'text/javascript; charset=utf-8',
  '.css':  'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png':  'image/png',
  '.jpg':  'image/jpeg',
  '.svg':  'image/svg+xml',
  '.ico':  'image/x-icon',
};

const server = createServer(async (req, res) => {
  try {
    if (req.method === 'POST' && req.url.startsWith('/api/save/')) {
      await handleSave(req, res);
      return;
    }
    if (req.method === 'GET') {
      await handleGet(req, res);
      return;
    }
    res.writeHead(405); res.end('Method Not Allowed');
  } catch (err) {
    console.error('[server]', err);
    res.writeHead(500, { 'Content-Type': 'text/plain' });
    res.end(`Server error: ${err.message}`);
  }
});

async function handleGet(req, res) {
  let urlPath = decodeURIComponent(req.url.split('?')[0]);
  if (urlPath === '/') urlPath = '/index.html';

  const target = normalize(join(ROOT, urlPath));
  if (!target.startsWith(ROOT)) {
    res.writeHead(403); res.end('Forbidden'); return;
  }

  try {
    const body = await readFile(target);
    const type = MIME[extname(target).toLowerCase()] || 'application/octet-stream';
    res.writeHead(200, {
      'Content-Type': type,
      'Cache-Control': 'no-cache',
    });
    res.end(body);
  } catch {
    res.writeHead(404); res.end('Not Found');
  }
}

async function handleSave(req, res) {
  // /api/save/<rel-path>  ->  assets/<rel-path>
  const rel = decodeURIComponent(req.url.slice('/api/save/'.length));
  if (!rel || rel.includes('..')) {
    res.writeHead(400); res.end('bad path'); return;
  }
  if (extname(rel).toLowerCase() !== '.json') {
    res.writeHead(400); res.end('only .json files can be saved'); return;
  }
  const target = normalize(join(ASSETS_ROOT, rel));
  if (!target.startsWith(ASSETS_ROOT + (process.platform === 'win32' ? '\\' : '/'))) {
    res.writeHead(403); res.end('outside assets/'); return;
  }

  const body = await readBody(req);
  let parsed;
  try {
    parsed = JSON.parse(body);
  } catch (err) {
    res.writeHead(400); res.end(`invalid JSON: ${err.message}`); return;
  }

  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, JSON.stringify(parsed, null, 2) + '\n', 'utf-8');
  console.log(`[save] ${rel} (${body.length} bytes)`);
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ ok: true, path: rel }));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    const MAX = 5 * 1024 * 1024;
    req.on('data', (c) => {
      total += c.length;
      if (total > MAX) {
        req.destroy();
        reject(new Error('payload too large'));
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf-8')));
    req.on('error', reject);
  });
}

server.listen(PORT, () => {
  console.log(`pixelgame  ->  http://localhost:${PORT}`);
});
