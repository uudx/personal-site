// T-18: the local preview server (tools/serve.mjs) must be safe and behave like the host.
// Regression tests for defects R-01 (crash on malformed URL), R-02 (sibling-folder traversal)
// and R-08 (no trailing-slash redirect) found by the agentic code review.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { createStaticServer } from '../tools/serve.mjs';

let base;
let server;
let port;

/** Raw request: Node's http client does not normalise the path, unlike a browser. */
const request = (rawPath) =>
  new Promise((resolve, reject) => {
    http
      .get({ host: '127.0.0.1', port, path: rawPath }, (res) => {
        let body = '';
        res.on('data', (c) => (body += c));
        res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body }));
      })
      .on('error', reject);
  });

before(async () => {
  base = await mkdtemp(path.join(os.tmpdir(), 'serve-test-'));
  const root = path.join(base, 'dist');
  await mkdir(path.join(root, 'kk'), { recursive: true });
  await mkdir(path.join(base, 'dist-old'), { recursive: true });
  await writeFile(path.join(root, 'index.html'), '<p>HOME</p>');
  await writeFile(path.join(root, '404.html'), '<p>NOT-FOUND-PAGE</p>');
  await writeFile(path.join(root, 'kk', 'index.html'), '<p>KK-HOME</p>');
  await writeFile(path.join(base, 'dist-old', 'secret.txt'), 'SECRET-OUTSIDE-ROOT');
  await writeFile(path.join(base, 'outside.txt'), 'SECRET-OUTSIDE-ROOT');
  server = createStaticServer(root);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  port = server.address().port;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
  await rm(base, { recursive: true, force: true });
});

test('T-18 preview server: serves pages, 404 page, security headers (FR-12)', async () => {
  const home = await request('/');
  assert.equal(home.status, 200);
  assert.match(home.body, /HOME/);
  assert.equal(home.headers['x-content-type-options'], 'nosniff');
  const missing = await request('/nope.html');
  assert.equal(missing.status, 404);
  assert.match(missing.body, /NOT-FOUND-PAGE/);
});

test('T-18 preview server: malformed percent escapes get 400 and do not crash it (R-01)', async () => {
  for (const bad of ['/%E0%A4%A', '/%', '/%zz', '/a%00b']) {
    const res = await request(bad);
    assert.equal(res.status, 400, bad);
  }
  assert.equal((await request('/')).status, 200, 'server must still be alive');
});

test('T-18 preview server: nothing outside the served folder is reachable, incl. sibling "dist-old" (R-02)', async () => {
  const attempts = [
    '/../dist-old/secret.txt',
    '/%2e%2e/dist-old/secret.txt',
    '/..%2fdist-old%2fsecret.txt',
    '/..%5Cdist-old%5Csecret.txt',
    '/../outside.txt',
    '/kk/../../outside.txt',
    '/..%5C..%5Coutside.txt',
  ];
  for (const attempt of attempts) {
    const res = await request(attempt);
    assert.ok(!res.body.includes('SECRET-OUTSIDE-ROOT'), `leaked via ${attempt}`);
  }
});

test('T-18 preview server: folder URL without trailing slash is redirected like Apache does (R-08)', async () => {
  const res = await request('/kk');
  assert.equal(res.status, 301);
  assert.equal(res.headers.location, '/kk/');
  const slash = await request('/kk/');
  assert.equal(slash.status, 200);
  assert.match(slash.body, /KK-HOME/);
  const evil = await request('//kk'); // must stay on this host (no protocol-relative redirect)
  assert.equal(evil.headers.location, '/kk/');
});
