#!/usr/bin/env node
// HTTP-level checks of a published copy of the site (no npm packages).
//   node tools/check-deployed.mjs https://your-name.freedev.app [--out docs/evidence/launch/deployed-check.md]
//   node tools/check-deployed.mjs https://your-name.site.je --browser --compare dist [--out ...]
//   node tools/check-deployed.mjs http://localhost:4173           (dry run against the local preview)
// It cannot replace looking at the site on a real phone, but it proves the mechanical part of
// "test the public URL": HTTPS and its certificate, every page in every language, assets, UTF-8, 404, headers.
//
// --browser: some free hosts (InfinityFree) answer a plain HTTP client with a small "browser check" page instead of the site.
// With --browser the same requests are made with fetch() from a page of the site inside a real, headless Edge/Chrome, which
// passes that check by itself exactly like a visitor does (nothing is solved, forged or bypassed by this tool).
// --compare <folder>: also checks that every file of the build folder (normally dist/) is on the server byte for byte
// (SHA-256), so the published site is provably the build of the committed sources.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import tls from 'node:tls';
import { ensureWebSocket, launch } from './lib/browser.mjs';

if (process.argv.includes('--browser')) ensureWebSocket();

const args = process.argv.slice(2);
const valueFlags = ['--out', '--compare'];
const target = args.find((a, i) => !a.startsWith('--') && !valueFlags.includes(args[i - 1]));
const outFile = args.includes('--out') ? args[args.indexOf('--out') + 1] : '';
const compareDir = args.includes('--compare') ? args[args.indexOf('--compare') + 1] || '' : '';
const useBrowser = args.includes('--browser');
if (!target) {
  console.error('Usage: node tools/check-deployed.mjs <https://public-url> [--browser] [--compare dist] [--out report.md]');
  process.exit(2);
}
if (args.includes('--compare') && !(compareDir && existsSync(compareDir))) {
  console.error(`--compare needs an existing build folder, got "${compareDir}"`);
  process.exit(2);
}
const base = target.replace(/\/+$/, '');
const isLocal = /^http:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?(\/|$)/.test(base);
const LANGS = ['kk', 'ru', 'en'];
const PAGES = ['index', 'education', 'learning', 'beyond', 'projects', 'plans', 'contact'];
const KAZAKH_LETTERS = /[ӘәҒғҚқҢңӨөҰұҮүҺһІі]/;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const results = [];
const add = (status, what, detail = '') => {
  results.push({ status, what, detail });
  console.log(`${status.padEnd(4)} ${what}${detail ? ` - ${detail}` : ''}`);
};
const check = (ok, what, detail = '') => add(ok ? 'PASS' : 'FAIL', what, ok ? '' : detail);

// A plain Node request. It is also used for http:// URLs, because a page of an https site may not fetch them.
async function plainGet(url, init = {}) {
  const res = await fetch(url, { redirect: 'manual', headers: { 'User-Agent': 'site-check/1.0 (course project)' }, ...init });
  const buf = Buffer.from(await res.arrayBuffer());
  return { res, buf, text: buf.toString('utf8'), sha256: createHash('sha256').update(buf).digest('hex'), size: buf.length, head: buf.subarray(0, 2048) };
}

// The same request made by a page of the site inside a real browser (--browser). Text is decoded as UTF-8; the SHA-256 is
// computed from the raw bytes (the browser has already removed the transfer compression).
let browser = null;
let page = null;
async function browserGet(url) {
  const r = await page.eval(`(async () => {
    const res = await fetch(${JSON.stringify(url)}, { cache: 'no-store' });
    const bytes = new Uint8Array(await res.arrayBuffer());
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
    const headers = {};
    res.headers.forEach((value, name) => { headers[name] = value; });
    return {
      status: res.status,
      headers,
      text: /text|xml|json|svg|javascript/i.test(res.headers.get('content-type') || '') ? new TextDecoder().decode(bytes) : '',
      sha256: Array.from(digest, (b) => b.toString(16).padStart(2, '0')).join(''),
      size: bytes.length,
      head: btoa(String.fromCharCode(...bytes.subarray(0, 2048))),
    };
  })()`);
  return { res: { status: r.status, headers: { get: (name) => r.headers[name.toLowerCase()] ?? null } }, buf: null, text: r.text, sha256: r.sha256, size: r.size, head: Buffer.from(r.head, 'base64') };
}

// Pixel size of a JPEG from its start-of-frame marker (the first 2 KB of a file are enough); null if it is not a JPEG.
function jpegSize(bytes) {
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  let i = 2;
  while (i + 9 < bytes.length && bytes[i] === 0xff) {
    const marker = bytes[i + 1];
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return { width: bytes.readUInt16BE(i + 7), height: bytes.readUInt16BE(i + 5) };
    i += 2 + bytes.readUInt16BE(i + 2);
  }
  return null;
}
const get = (url, init) => (useBrowser ? browserGet(url) : plainGet(url, init));

// The certificate is read from the TLS handshake itself, so it does not depend on what the host answers over HTTP.
function certificateOf(host) {
  return new Promise((resolve, reject) => {
    const socket = tls.connect({ host, port: 443, servername: host, timeout: 15000 }, () => {
      const cert = socket.getPeerCertificate();
      socket.end();
      resolve(cert);
    });
    socket.on('timeout', () => socket.destroy(new Error('TLS handshake timed out')));
    socket.on('error', reject);
  });
}

// --- 1. transport ----------------------------------------------------------------------------
if (isLocal) add('WARN', 'HTTPS', 'local dry run: HTTPS is only checked for the public URL');
else check(base.startsWith('https://'), 'public URL uses HTTPS', `got ${base}`);

if (!isLocal && base.startsWith('https://')) {
  // Node rejects an untrusted, expired or wrong-name certificate by itself, so a successful handshake already proves all three.
  const host = new URL(base).hostname;
  try {
    const cert = await certificateOf(host);
    const daysLeft = Math.floor((new Date(cert.valid_to) - Date.now()) / 86400000);
    const issuer = [cert.issuer?.O, cert.issuer?.CN].filter(Boolean).join(' / ');
    const detail = `issued by ${issuer}, valid until ${cert.valid_to} (${daysLeft} days left); names: ${cert.subjectaltname || cert.subject?.CN}`;
    add(daysLeft >= 14 ? 'PASS' : 'WARN', `TLS certificate is trusted and matches ${host}`, detail);
  } catch (error) {
    add('FAIL', `TLS certificate for ${host}`, error.message);
  }
}

// Plain clients get the host's own browser-check page over http:// as well (status 200), which says nothing about redirects.
// In --browser mode the http:// question is answered at the end by opening the address in the real browser.
if (!isLocal && base.startsWith('https://') && !useBrowser) {
  try {
    const plain = await plainGet(base.replace(/^https:/, 'http:') + '/');
    const to = plain.res.headers.get('location') || '';
    if ([301, 302, 307, 308].includes(plain.res.status) && to.startsWith('https://')) add('PASS', 'http:// redirects to https://', `${plain.res.status} -> ${to}`);
    else add('WARN', 'http:// does not redirect to https://', `status ${plain.res.status}; the page script upgrades release builds, or enable the commented rule in .htaccess`);
  } catch (error) {
    add('WARN', 'http:// request failed', error.message);
  }
}

if (useBrowser) {
  browser = await launch();
  page = await browser.newPage({ width: 1280, height: 900 });
  console.log(`Browser: ${browser.version}`);
  // The host may first answer with a tiny JavaScript page that sets a cookie and reloads. Load a page of the site until the real
  // document (it has <html lang>) is there, so that every fetch() below runs from the site's own origin with that cookie.
  for (let attempt = 0; attempt < 6; attempt += 1) {
    try {
      await page.goto(`${base}/en/index.html`);
      if (await page.eval('document.documentElement.lang')) break;
    } catch {
      /* the page was replaced by the reload; try again */
    }
    await sleep(700);
  }
}

// --- 2. every page ---------------------------------------------------------------------------
const seenTitles = new Map();
const assets = new Set();
let challenge = false;
const pages = [{ url: `${base}/`, lang: null, name: 'root chooser' }];
for (const lang of LANGS) for (const slug of PAGES) pages.push({ url: `${base}/${lang}/${slug}.html`, lang, name: `${lang}/${slug}.html` });

for (const p of pages) {
  let r;
  try {
    r = await get(p.url);
  } catch (error) {
    add('FAIL', `${p.name} reachable`, error.message);
    continue;
  }
  if (/aes\.js|slowAES|requires Javascript/i.test(r.text) && !/<html lang=/.test(r.text)) {
    challenge = true;
    add('FAIL', `${p.name} returned the host's browser-check page`, 'automated clients are challenged; use --browser or verify manually in a browser (see docs/08-deployment-launch.md)');
    continue;
  }
  const type = r.res.headers.get('content-type') || '';
  check(r.res.status === 200, `${p.name}: HTTP 200`, `status ${r.res.status}`);
  check(/text\/html/i.test(type), `${p.name}: served as HTML`, type);
  check(!r.text.includes('�'), `${p.name}: valid UTF-8 (no replacement characters)`, 'found U+FFFD');
  check(/<meta charset="utf-8">/i.test(r.text) || /utf-8/i.test(type), `${p.name}: UTF-8 declared`);
  if (p.lang) {
    check(new RegExp(`<html lang="${p.lang}">`).test(r.text), `${p.name}: <html lang="${p.lang}">`);
    const title = /<title>([^<]*)<\/title>/.exec(r.text)?.[1] || '';
    check(title.length > 3 && !seenTitles.has(title), `${p.name}: unique title`, seenTitles.has(title) ? `same as ${seenTitles.get(title)}` : 'missing');
    seenTitles.set(title, p.name);
    check(!/TODO/.test(r.text), `${p.name}: no TODO placeholder text`);
    if (p.lang === 'kk') check(KAZAKH_LETTERS.test(r.text), `${p.name}: Kazakh letters present and intact`);
    check(!/(?:href|src)="http:\/\//i.test(r.text), `${p.name}: no http:// (mixed-content) resources`);
  }
  for (const m of r.text.matchAll(/(?:href|src)="([^"#]+)(?:#[^"]*)?"/g)) {
    const ref = m[1];
    if (/^(https?:|mailto:|data:|\/\/)/.test(ref)) continue;
    assets.add(new URL(ref, p.url).href);
  }
}

// --- 3. every internal link / asset ----------------------------------------------------------
let brokenLinks = 0;
for (const url of assets) {
  try {
    const r = await get(url);
    if (r.res.status !== 200) {
      brokenLinks += 1;
      add('FAIL', `link/asset resolves: ${url.replace(base, '')}`, `status ${r.res.status}`);
    }
  } catch (error) {
    brokenLinks += 1;
    add('FAIL', `link/asset resolves: ${url.replace(base, '')}`, error.message);
  }
}
if (!challenge) check(brokenLinks === 0, `all ${assets.size} internal links and assets answer 200`);

// --- 3b. the files on the server are the files of the build (optional, --compare) -------------------
if (compareDir) {
  const walk = (dir, prefix = '') =>
    readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name), `${prefix}${e.name}/`) : [`${prefix}${e.name}`]));
  const files = walk(compareDir).filter((f) => f !== '.htaccess'); // the server never shows .htaccess, so it cannot be compared
  let same = 0;
  const different = [];
  const reencoded = [];
  for (const rel of files) {
    try {
      const r = await get(`${base}/${rel}`);
      const localBytes = readFileSync(path.join(compareDir, rel));
      if (r.sha256 === createHash('sha256').update(localBytes).digest('hex')) {
        same += 1;
        continue;
      }
      // Code and text must match exactly. A JPEG with the same pixel size but other bytes has been re-encoded by the host
      // (InfinityFree does this to uploaded JPEG files); that is reported as a warning with the numbers, not hidden.
      const mine = r.res.status === 200 && /\.jpe?g$/i.test(rel) ? jpegSize(localBytes) : null;
      const served = mine ? jpegSize(r.head) : null;
      if (mine && served && mine.width === served.width && mine.height === served.height) {
        reencoded.push(`${rel} (${mine.width}x${mine.height} px both; ${localBytes.length} bytes sent, ${r.size} bytes on the server)`);
      } else {
        different.push(`${rel} (status ${r.res.status})`);
      }
    } catch (error) {
      different.push(`${rel} (${error.message})`);
    }
  }
  check(
    different.length === 0,
    `no file of ${compareDir}/ is missing or changed on the server: ${same} of ${files.length} byte for byte (SHA-256)${reencoded.length ? `, ${reencoded.length} re-encoded image (see warning)` : ''}; .htaccess is not served and not compared`,
    `different or missing: ${different.join(', ')}`,
  );
  if (reencoded.length) add('WARN', 'the host re-encoded an uploaded image (same pixel size, other bytes)', reencoded.join('; '));
}

// --- 4. error handling, headers, robots -------------------------------------------------------
try {
  const missing = await get(`${base}/this-page-does-not-exist-${Date.now()}.html`);
  check(missing.res.status === 404, 'unknown URL answers HTTP 404', `status ${missing.res.status}`);
  check(/Page not found/.test(missing.text) && /\/kk\/index\.html/.test(missing.text), 'custom multilingual 404 page is shown');
} catch (error) {
  add('FAIL', '404 check', error.message);
}
try {
  const home = await get(`${base}/en/index.html`);
  const h = (name) => home.res.headers.get(name);
  check(/nosniff/i.test(h('x-content-type-options') || ''), 'header X-Content-Type-Options: nosniff', 'missing (hosting may ignore .htaccess)');
  if (h('content-security-policy')) add('PASS', 'header Content-Security-Policy present');
  else add('WARN', 'no Content-Security-Policy header', 'the same policy is also delivered in a <meta> tag, so pages stay protected');
  if (h('strict-transport-security') || isLocal) add('PASS', 'Strict-Transport-Security present or local');
  else add('WARN', 'no Strict-Transport-Security header', 'optional on free hosting');
  if (!isLocal) {
    const cache = h('cache-control') || '';
    const age = Number(/max-age=(\d+)/.exec(cache)?.[1] ?? 0);
    if (age > 86400) add('WARN', 'HTML pages are cacheable for a long time', `Cache-Control: ${cache}; a visitor may keep an old copy after an update until the cache expires or the page is reloaded with Ctrl+F5`);
  }
} catch (error) {
  add('FAIL', 'header check', error.message);
}
try {
  const robots = await get(`${base}/robots.txt`);
  check(robots.res.status === 200 && /User-agent/i.test(robots.text), 'robots.txt is served');
} catch (error) {
  add('FAIL', 'robots.txt', error.message);
}

// --- 5. what a visitor who types the http:// address gets (browser mode only) -----------------------
// This goes last: afterwards the page is on the http:// origin and can no longer fetch the https:// pages.
if (useBrowser && !isLocal && base.startsWith('https://')) {
  try {
    await page.goto(`${base.replace(/^https:/, 'http:')}/en/index.html`);
    let protocol = '';
    for (let i = 0; i < 12 && protocol !== 'https:'; i += 1) {
      protocol = await page.eval('location.protocol').catch(() => '');
      if (protocol !== 'https:') await sleep(500);
    }
    if (protocol === 'https:') add('PASS', 'opening the http:// address in a real browser ends on https://', 'moved by the page script (data-https-upgrade) or by the browser itself; this check cannot tell which, and .htaccess has no redirect rule');
    else add('WARN', 'opening the http:// address in a real browser stays on http://', `protocol ${protocol || 'unknown'}; enable the https redirect (see docs/08)`);
  } catch (error) {
    add('WARN', 'http:// request failed in the browser', error.message);
  }
}
if (browser) await browser.close();

// --- report ----------------------------------------------------------------------------------
const count = (s) => results.filter((r) => r.status === s).length;
const summary = `PASS ${count('PASS')} / WARN ${count('WARN')} / FAIL ${count('FAIL')}`;
console.log(`\n${summary}`);
if (outFile) {
  const lines = [
    '# Deployed-site check',
    '',
    `- URL: ${base}`,
    `- Run at: ${new Date().toISOString()} (UTC)`,
    `- Tool: tools/check-deployed.mjs (Node ${process.version})`,
    `- Requests made by: ${useBrowser ? `fetch() inside a page of the site in ${browser.version} (real browser, passes the host's browser check by itself)` : 'Node fetch (plain HTTP client)'}`,
    ...(compareDir ? [`- Compared with the build folder: ${compareDir}/`] : []),
    `- Result: **${summary}**`,
    '',
    '| Result | Check | Detail |',
    '|---|---|---|',
    ...results.map((r) => `| ${r.status} | ${r.what.replace(/\|/g, '/')} | ${r.detail.replace(/\|/g, '/')} |`),
    '',
  ];
  mkdirSync(path.dirname(path.resolve(outFile)), { recursive: true });
  writeFileSync(outFile, lines.join('\n'));
  console.log(`Report written to ${outFile}`);
}
process.exit(count('FAIL') ? 1 : 0);
