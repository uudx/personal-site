#!/usr/bin/env node
// HTTP-level checks of a published copy of the site (no npm packages).
//   node tools/check-deployed.mjs https://your-name.freedev.app [--out docs/evidence/launch/deployed-check.md]
//   node tools/check-deployed.mjs http://localhost:4173           (dry run against the local preview)
// It cannot replace looking at the site on a real phone, but it proves the mechanical part of
// "test the public URL": HTTPS, every page in every language, assets, UTF-8, 404, headers.
import { writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const target = args.find((a) => !a.startsWith('--') && args[args.indexOf(a) - 1] !== '--out');
const outFile = args.includes('--out') ? args[args.indexOf('--out') + 1] : '';
if (!target) {
  console.error('Usage: node tools/check-deployed.mjs <https://public-url> [--out report.md]');
  process.exit(2);
}
const base = target.replace(/\/+$/, '');
const isLocal = /^http:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?(\/|$)/.test(base);
const LANGS = ['kk', 'ru', 'en'];
const PAGES = ['index', 'education', 'learning', 'beyond', 'projects', 'plans', 'contact'];
const KAZAKH_LETTERS = /[ӘәҒғҚқҢңӨөҰұҮүҺһІі]/;

const results = [];
const add = (status, what, detail = '') => {
  results.push({ status, what, detail });
  console.log(`${status.padEnd(4)} ${what}${detail ? ` - ${detail}` : ''}`);
};
const check = (ok, what, detail = '') => add(ok ? 'PASS' : 'FAIL', what, ok ? '' : detail);

async function get(url, init = {}) {
  const res = await fetch(url, { redirect: 'manual', headers: { 'User-Agent': 'site-check/1.0 (course project)' }, ...init });
  const buf = Buffer.from(await res.arrayBuffer());
  return { res, buf, text: buf.toString('utf8') };
}

// --- 1. transport ----------------------------------------------------------------------------
if (isLocal) add('WARN', 'HTTPS', 'local dry run: HTTPS is only checked for the public URL');
else check(base.startsWith('https://'), 'public URL uses HTTPS', `got ${base}`);

if (!isLocal && base.startsWith('https://')) {
  try {
    const plain = await get(base.replace(/^https:/, 'http:') + '/');
    const to = plain.res.headers.get('location') || '';
    if ([301, 302, 307, 308].includes(plain.res.status) && to.startsWith('https://')) add('PASS', 'http:// redirects to https://', `${plain.res.status} -> ${to}`);
    else add('WARN', 'http:// does not redirect to https://', `status ${plain.res.status}; the page script upgrades release builds, or enable the commented rule in .htaccess`);
  } catch (error) {
    add('WARN', 'http:// request failed', error.message);
  }
}

// --- 2. every page ---------------------------------------------------------------------------
const seenTitles = new Map();
const assets = new Set();
let challenge = false;
const pages = [{ url: `${base}/`, lang: null, name: 'root chooser' }];
for (const lang of LANGS) for (const page of PAGES) pages.push({ url: `${base}/${lang}/${page}.html`, lang, name: `${lang}/${page}.html` });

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
    add('FAIL', `${p.name} returned the host's browser-check page`, 'automated clients are challenged; verify manually in a browser (see docs/08-deployment-launch.md)');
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
} catch (error) {
  add('FAIL', 'header check', error.message);
}
try {
  const robots = await get(`${base}/robots.txt`);
  check(robots.res.status === 200 && /User-agent/i.test(robots.text), 'robots.txt is served');
} catch (error) {
  add('FAIL', 'robots.txt', error.message);
}

// --- report ----------------------------------------------------------------------------------
const count = (s) => results.filter((r) => r.status === s).length;
const summary = `PASS ${count('PASS')} / WARN ${count('WARN')} / FAIL ${count('FAIL')}`;
console.log(`\n${summary}`);
if (outFile) {
  const lines = [
    '# Deployed-site check',
    '',
    `- URL: ${base}`,
    `- Run at: ${new Date().toISOString()}`,
    `- Tool: tools/check-deployed.mjs (Node ${process.version})`,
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
