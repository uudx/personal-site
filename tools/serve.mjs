// Minimal static file server for local preview of ./dist (no dependencies).
// Usage: node tools/serve.mjs [port]
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIST = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const PORT = Number(process.argv[2] || process.env.PORT || 4173);

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};

async function resolveFile(urlPath) {
  const clean = decodeURIComponent(urlPath.split('?')[0]);
  const target = path.normalize(path.join(DIST, clean));
  if (!target.startsWith(DIST)) return null; // path traversal guard
  try {
    const info = await stat(target);
    return info.isDirectory() ? path.join(target, 'index.html') : target;
  } catch {
    return null;
  }
}

http
  .createServer(async (req, res) => {
    let file = await resolveFile(req.url);
    let status = 200;
    if (!file) {
      file = path.join(DIST, '404.html');
      status = 404;
    }
    try {
      const body = await readFile(file);
      res.writeHead(status, {
        'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream',
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'no-store',
      });
      res.end(body);
    } catch {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found - run "npm run build" first.');
    }
  })
  .listen(PORT, () => console.log(`Serving ${DIST} at http://localhost:${PORT}`));
