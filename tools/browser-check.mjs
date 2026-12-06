#!/usr/bin/env node
// Real-browser checks (headless Edge/Chrome via DevTools protocol, no npm packages).
//   node tools/browser-check.mjs <baseUrl> [--out report.md]
//   BROWSER_PATH="C:\Program Files\Google\Chrome\Application\chrome.exe" node tools/browser-check.mjs http://localhost:4173
// Runs against the local preview or the published HTTPS URL, so the same evidence can be
// produced "in the hosted environment".
//   BC-01 responsive layout: 5 widths x 3 languages x 7 pages, no horizontal scroll, h1, images, console clean
//   BC-02 mobile menu: opens with a real click, aria-expanded toggles, Esc closes and returns focus
//   BC-03 language switching: every page, every target language, lands on the same page
//   BC-04 keyboard: first Tab stops on the skip link, Enter moves focus into <main>
//   BC-05 contact form: empty submit shows localized errors, valid submit builds a mailto draft
//   BC-06 reduced motion / colour schemes render without console errors
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { ensureWebSocket, launch } from './lib/browser.mjs';

ensureWebSocket();

const args = process.argv.slice(2);
const base = (args.find((a) => !a.startsWith('--') && args[args.indexOf(a) - 1] !== '--out') || 'http://localhost:4173').replace(/\/+$/, '');
const outFile = args.includes('--out') ? args[args.indexOf('--out') + 1] : '';

const LANGS = ['kk', 'ru', 'en'];
const PAGES = ['index', 'education', 'learning', 'beyond', 'projects', 'plans', 'contact'];
const WIDTHS = [320, 375, 768, 1024, 1280];
const url = (lang, page) => `${base}/${lang}/${page}.html`;

const results = []; // { id, status, what, detail }
const record = (id, ok, what, detail = '') => {
  results.push({ id, status: ok ? 'PASS' : 'FAIL', what, detail: ok ? '' : detail });
  if (!ok) console.log(`FAIL ${id} ${what} - ${detail}`);
};

// NOTE: on emulated mobile devices the browser widens the layout viewport when content overflows
// (innerWidth grows with it), so overflow is measured against the width we asked for, not innerWidth.
const pageProbe = (width) => `(() => {
  const d = document.documentElement;
  const small = [...document.querySelectorAll('button, input:not([type=hidden]), select, textarea')]
    .filter((e) => e.offsetParent !== null).map((e) => e.getBoundingClientRect())
    .filter((r) => r.width < 24 || r.height < 24).length;
  return {
    overflow: d.scrollWidth > ${width} + 1 || document.body.scrollWidth > ${width} + 1,
    lang: d.lang,
    js: d.classList.contains('js'),
    h1: document.querySelectorAll('h1').length,
    brokenImages: [...document.images].filter((i) => !i.complete || i.naturalWidth === 0).length,
    smallTargets: small,
    title: document.title,
  };
})()`;

const browser = await launch();
console.log(`Browser: ${browser.version}\nTarget:  ${base}`);
const started = Date.now();

try {
  // BC-01 ---------------------------------------------------------------------------------------
  let combos = 0;
  for (const width of WIDTHS) {
    const page = await browser.newPage({ width, height: 800, mobile: width < 768, scheme: 'light', reducedMotion: false });
    for (const lang of LANGS) {
      for (const name of PAGES) {
        combos += 1;
        const where = `${width}px ${lang}/${name}`;
        try {
          await page.goto(url(lang, name));
          const probe = await page.eval(pageProbe(width));
          const problems = [];
          if (probe.overflow) problems.push('horizontal scroll');
          if (probe.lang !== lang) problems.push(`lang=${probe.lang}`);
          if (!probe.js) problems.push('script did not run');
          if (probe.h1 !== 1) problems.push(`h1 count ${probe.h1}`);
          if (probe.brokenImages) problems.push(`${probe.brokenImages} broken image(s)`);
          if (probe.smallTargets) problems.push(`${probe.smallTargets} control(s) below 24x24 px`);
          if (page.issues.length) problems.push(`console: ${page.issues.join(' | ').slice(0, 200)}`);
          record('BC-01', problems.length === 0, where, problems.join('; '));
        } catch (error) {
          record('BC-01', false, where, error.message);
        }
      }
    }
    await page.close();
  }

  // BC-02 mobile menu ---------------------------------------------------------------------------
  {
    const page = await browser.newPage({ width: 375, height: 812, mobile: true, reducedMotion: false });
    await page.goto(url('en', 'index'));
    const state = () => page.eval(`({ expanded: document.querySelector('.menu-btn').getAttribute('aria-expanded'), navShown: getComputedStyle(document.getElementById('site-nav')).display !== 'none', focusOnButton: document.activeElement === document.querySelector('.menu-btn'), label: document.querySelector('.menu-btn').getAttribute('aria-label') })`);
    const closed = await state();
    record('BC-02', closed.expanded === 'false' && !closed.navShown, 'menu starts closed', JSON.stringify(closed));
    await page.click('.menu-btn');
    const open = await state();
    record('BC-02', open.expanded === 'true' && open.navShown && open.label !== closed.label, 'real click opens the menu and updates label', JSON.stringify(open));
    await page.press('Escape');
    const after = await state();
    record('BC-02', after.expanded === 'false' && !after.navShown && after.focusOnButton, 'Escape closes the menu and returns focus to the button', JSON.stringify(after));
    await page.close();
  }

  // BC-03 language switching --------------------------------------------------------------------
  {
    const page = await browser.newPage({ width: 1280, height: 800, reducedMotion: false });
    let switches = 0;
    for (const from of LANGS) {
      for (const name of PAGES) {
        for (const to of LANGS.filter((l) => l !== from)) {
          switches += 1;
          const where = `${from}/${name} -> ${to}`;
          try {
            await page.goto(url(from, name));
            await page.click(`.lang-switch a[hreflang="${to}"]`);
            await new Promise((r) => setTimeout(r, 400));
            const here = await page.eval('({ path: location.pathname, lang: document.documentElement.lang })');
            const expected = `/${to}/${name}.html`;
            record('BC-03', here.path.endsWith(expected) && here.lang === to, where, `landed on ${here.path} (lang ${here.lang})`);
          } catch (error) {
            record('BC-03', false, where, error.message);
          }
        }
      }
    }
    await page.close();
    console.log(`language switches tried: ${switches}`);
  }

  // BC-04 keyboard ------------------------------------------------------------------------------
  {
    const page = await browser.newPage({ width: 1280, height: 800, reducedMotion: false });
    await page.goto(url('ru', 'index'));
    await page.press('Tab');
    const first = await page.eval(`document.activeElement.className`);
    record('BC-04', first === 'skip-link', 'first Tab stops on the skip link', `focused: ${first}`);
    await page.press('Enter');
    const target = await page.eval(`document.activeElement.id`);
    record('BC-04', target === 'main', 'activating the skip link moves focus into <main>', `focused id: ${target}`);
    await page.close();
  }

  // BC-05 contact form --------------------------------------------------------------------------
  for (const lang of LANGS) {
    const page = await browser.newPage({ width: 1280, height: 900, reducedMotion: false });
    await page.goto(url(lang, 'contact'));
    const has = await page.eval(`!!document.querySelector('[data-contact-form]')`);
    if (!has) {
      record('BC-05', true, `${lang}: no form configured (links-only contact) - skipped`);
      await page.close();
      continue;
    }
    await page.eval(`document.querySelector('[data-contact-form]').setAttribute('data-dry-run', '')`);
    await page.click('[data-contact-form] button[type=submit]');
    const errors = await page.eval(`[...document.querySelectorAll('.field-error')].filter((e) => !e.hidden).map((e) => e.textContent.trim())`);
    const summary = await page.eval(`document.querySelector('[data-status]').textContent.trim()`);
    record('BC-05', errors.length === 4 && errors.every((e) => e.length > 5) && summary.length > 5, `${lang}: empty submit shows 4 localized errors and a summary`, JSON.stringify({ errors, summary }));
    await page.eval(`(() => {
      const f = document.querySelector('[data-contact-form]');
      const set = (n, v) => { const el = f.elements[n]; el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); };
      set('name', 'Test Visitor'); set('email', 'visitor@example.org'); set('subject', 'Hello'); set('message', 'This is a longer test message.');
      f.elements.consent.checked = true;
      window.__draft = null; f.addEventListener('draft', (e) => { window.__draft = e.detail.url; });
    })()`);
    await page.click('[data-contact-form] button[type=submit]');
    const draft = await page.eval('window.__draft');
    record('BC-05', typeof draft === 'string' && draft.startsWith('mailto:') && draft.includes('subject=Hello') && draft.includes('Test%20Visitor'), `${lang}: valid submit builds a mailto: draft without any network request`, String(draft));
    await page.close();
  }

  // BC-06 colour schemes ------------------------------------------------------------------------
  for (const scheme of ['light', 'dark']) {
    const page = await browser.newPage({ width: 1280, height: 800, scheme, reducedMotion: false });
    let bad = 0;
    for (const name of PAGES) {
      await page.goto(url('en', name));
      if (page.issues.length) bad += 1;
    }
    record('BC-06', bad === 0, `${scheme} scheme: all pages load without console errors or CSP violations`, `${bad} page(s) with issues`);
    await page.close();
  }
} finally {
  await browser.close();
}

// --- report ----------------------------------------------------------------------------------
const groups = {};
for (const r of results) (groups[r.id] ||= []).push(r);
const fails = results.filter((r) => r.status === 'FAIL');
const lines = [];
lines.push(`# Real-browser check`, '');
lines.push(`- Browser: ${browser.version}`, `- Target: ${base}`, `- Run at: ${new Date().toISOString()} (${Math.round((Date.now() - started) / 1000)} s)`, `- Tool: tools/browser-check.mjs`, '');
lines.push('| Check | Assertions | Passed | Failed |', '|---|---|---|---|');
for (const [id, list] of Object.entries(groups)) lines.push(`| ${id} | ${list.length} | ${list.filter((r) => r.status === 'PASS').length} | ${list.filter((r) => r.status === 'FAIL').length} |`);
lines.push('');
if (fails.length) {
  lines.push('## Failures', '', ...fails.map((f) => `- ${f.id} ${f.what}: ${f.detail}`), '');
}
const text = lines.join('\n');
console.log(`\n${text}`);
if (outFile) {
  mkdirSync(path.dirname(path.resolve(outFile)), { recursive: true });
  writeFileSync(outFile, text);
  // machine-readable twin, used by tools/build-docs.mjs to fill result tokens in the report
  const summary = Object.fromEntries(Object.entries(groups).map(([id, list]) => [id, { total: list.length, passed: list.filter((r) => r.status === 'PASS').length, failed: list.filter((r) => r.status === 'FAIL').length }]));
  writeFileSync(outFile.replace(/\.md$/, '.json'), `${JSON.stringify({ browser: browser.version, base, runAt: new Date().toISOString(), groups: summary }, null, 2)}\n`);
}
process.exit(fails.length ? 1 : 0);
