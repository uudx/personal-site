// Minimal static file server for local preview of ./dist (no dependencies).
// Usage: node tools/serve.mjs [port]
// Behaves like the production Apache host where it matters for testing: a folder URL
// without a trailing slash is redirected (so relative links keep working), unknown URLs get
// 404.html, and nothing outside the served folder can ever be read.
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const DEFAULT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');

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

/**
 * Map a request URL to { file } | { redirect } | { status } without ever leaving `root`.
 * - malformed percent escapes and NUL bytes -> 400 (never throws)
 * - `..` segments are collapsed before joining, and the final path is re-checked with
 *   path.relative so sibling folders such as `dist-old` cannot be reached
 */
export async function resolveRequest(root, rawUrl) {
  const [pathPart, ...queryParts] = String(rawUrl).split('?');
  const query = queryParts.length ? `?${queryParts.join('?')}` : '';
  let pathname;
  try {
    pathname = decodeURIComponent(pathPart.split('#')[0]);
  } catch {
    return { status: 400 };
  }
  if (pathname.includes('\0')) return { status: 400 };

  const normalized = path.posix.normalize(`/${pathname}`);
  const target = path.resolve(root, `.${normalized}`);
  const rel = path.relative(root, target);
  if (rel === '..' || rel.startsWith(`..${path.sep}`) || path.isAbsolute(rel)) return { status: 404 };

  try {
    const info = await stat(target);
    if (!info.isDirectory()) return { file: target };
    if (!normalized.endsWith('/') && !pathname.endsWith('/')) return { redirect: `${encodeURI(normalized)}/${query}` };
    const index = path.join(target, 'index.html');
    await stat(index);
    return { file: index };
  } catch {
    return { status: 404 };
  }
}

export function createStaticServer(root = DEFAULT_ROOT) {
  return http.createServer(async (req, res) => {
    try {
      const found = await resolveRequest(root, req.url || '/');
      if (found.redirect) {
        res.writeHead(301, { Location: found.redirect, 'Cache-Control': 'no-store' });
        res.end();
        return;
      }
      let file = found.file;
      let status = 200;
      if (found.status === 400) {
        res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8', 'X-Content-Type-Options': 'nosniff' });
        res.end('Bad request');
        return;
      }
      if (!file) {
        file = path.join(root, '404.html');
        status = 404;
      }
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
  });
}

const invokedDirectly = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (invokedDirectly) {
  const port = Number(process.argv[2] || process.env.PORT || 4173);
  createStaticServer().listen(port, () => console.log(`Serving ${DEFAULT_ROOT} at http://localhost:${port}`));
}
