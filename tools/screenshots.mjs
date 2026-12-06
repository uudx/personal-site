#!/usr/bin/env node
// Captures reproducible evidence screenshots with headless Edge/Chrome (no npm packages).
//   node tools/screenshots.mjs <baseUrl> <outDir>
//   node tools/screenshots.mjs http://localhost:4173 docs/evidence/dev
//   node tools/screenshots.mjs https://your-name.freedev.app docs/evidence/launch
// Real device emulation is used (viewport width, touch, prefers-color-scheme), so mobile
// shots are genuinely 375 px wide. Writes PNG files plus manifest.json for the report.
import { mkdirSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { ensureWebSocket, launch } from './lib/browser.mjs';

ensureWebSocket();

const [baseArg = 'http://localhost:4173', outArg = 'docs/evidence/dev'] = process.argv.slice(2);
const base = baseArg.replace(/\/+$/, '');
const outDir = path.resolve(outArg);
mkdirSync(outDir, { recursive: true });

const viewports = {
  desktop: { width: 1280, height: 900, mobile: false, scale: 1 },
  tablet: { width: 768, height: 1024, mobile: false, scale: 1 },
  mobile: { width: 375, height: 812, mobile: true, scale: 2 },
};

// { vp, scheme, lang, page, full, action? }
const shots = [
  { vp: 'desktop', scheme: 'light', lang: 'en', page: 'index', full: true },
  { vp: 'desktop', scheme: 'light', lang: 'ru', page: 'index', full: true },
  { vp: 'desktop', scheme: 'light', lang: 'kk', page: 'index', full: true },
  { vp: 'desktop', scheme: 'dark', lang: 'en', page: 'index', full: false },
  { vp: 'desktop', scheme: 'light', lang: 'en', page: 'education', full: true },
  { vp: 'desktop', scheme: 'light', lang: 'en', page: 'learning', full: true },
  { vp: 'desktop', scheme: 'light', lang: 'en', page: 'projects', full: true },
  { vp: 'desktop', scheme: 'light', lang: 'kk', page: 'contact', full: true },
  { vp: 'desktop', scheme: 'light', lang: 'en', page: 'contact', full: false, name: 'form-errors', action: "document.querySelector('[data-contact-form] button[type=submit]').click()" },
  { vp: 'tablet', scheme: 'light', lang: 'en', page: 'index', full: true },
  { vp: 'tablet', scheme: 'light', lang: 'ru', page: 'education', full: true },
  { vp: 'mobile', scheme: 'light', lang: 'kk', page: 'index', full: false },
  { vp: 'mobile', scheme: 'light', lang: 'ru', page: 'index', full: false },
  { vp: 'mobile', scheme: 'light', lang: 'en', page: 'index', full: true, scaleOverride: 1 },
  { vp: 'mobile', scheme: 'light', lang: 'kk', page: 'index', full: false, name: 'menu-open', action: "document.querySelector('.menu-btn').click()" },
  { vp: 'mobile', scheme: 'dark', lang: 'ru', page: 'contact', full: false },
];

const browser = await launch();
const manifest = [];
let failed = 0;
try {
  for (const s of shots) {
    const vp = viewports[s.vp];
    const url = `${base}/${s.lang}/${s.page === 'index' ? 'index' : s.page}.html`;
    const file = `${s.vp}-${s.scheme}-${s.lang}-${s.name || s.page}.png`;
    const target = path.join(outDir, file);
    const page = await browser.newPage({ ...vp, scheme: s.scheme, scale: s.scaleOverride || vp.scale });
    try {
      await page.goto(url);
      if (s.action) {
        await page.eval(s.action);
        await new Promise((r) => setTimeout(r, 300));
      }
      await page.screenshot(target, { fullPage: s.full });
      const bytes = statSync(target).size;
      manifest.push({ file, url, viewport: `${vp.width}px`, scheme: s.scheme, lang: s.lang, page: s.page, note: s.name || '', bytes, taken: new Date().toISOString() });
      console.log(`ok   ${file}  (${vp.width}px, ${s.scheme}, ${Math.round(bytes / 1024)} KB)`);
    } catch (error) {
      failed += 1;
      console.log(`FAIL ${file}: ${error.message}`);
    } finally {
      await page.close();
    }
  }
} finally {
  await browser.close();
}

writeFileSync(path.join(outDir, 'manifest.json'), `${JSON.stringify({ browser: browser.version, base, shots: manifest }, null, 2)}\n`);
if (failed) {
  console.error(`${failed} screenshot(s) failed`);
  process.exit(1);
}
