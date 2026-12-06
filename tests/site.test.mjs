// Automated checks. Test names carry their ID (T-xx) so docs/04-testing.md can trace them to
// acceptance criteria (AC-xx), requirements (FR/NFR) and results.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { readFile, mkdtemp, mkdir, copyFile, writeFile, rm } from 'node:fs/promises';
import {
  ROOT, buildToTemp, listFiles, readText, readJson, findTags, parseAttrs, stripTags, block,
  contrast, cssTokens, stripAtBlocks,
} from './helpers.mjs';
import { html, esc, fill } from '../src/templates/html.mjs';
import { build, releaseProblems, checkParity, contentProblems } from '../build.mjs';
import { JS_SNIPPET, SNIPPET_HASH } from '../src/templates/layout.mjs';

let site; // { out, files, pages: [{lang,id,file,html}], cfg, T }

before(async () => {
  const cfg = await readJson(path.join(ROOT, 'site.config.json'));
  const T = {};
  for (const l of cfg.languages) T[l.code] = await readJson(path.join(ROOT, 'src/content', `${l.code}.json`));
  const built = await buildToTemp();
  const files = await listFiles(built.out);
  const fileFor = (id) => (id === 'home' ? 'index.html' : `${id}.html`);
  const pages = [];
  for (const { code } of cfg.languages) {
    for (const id of cfg.pages) {
      const file = `${code}/${fileFor(id)}`;
      pages.push({ lang: code, id, file, html: await readText(path.join(built.out, file)) });
    }
  }
  site = { ...built, files, pages, cfg, T, fileFor };
});

after(async () => site && (await site.cleanup()));

const allHtml = () => site.files.filter((f) => f.endsWith('.html'));

// Phone-like = 9+ digits in one run of digits/separators; ISO dates (2026-12-07) are not phone numbers.
const phoneLike = (text) =>
  [...text.matchAll(/\+?\d[\d\s().-]{7,}\d/g)]
    .map((m) => m[0].trim())
    .filter((s) => !/^\d{4}-\d{2}-\d{2}$/.test(s) && s.replace(/\D/g, '').length >= 9);

// ---------------------------------------------------------------------------------------------
test('T-01 build output has every page in every language plus root, 404 and assets (FR-01..07, FR-12)', () => {
  assert.equal(site.pages.length, site.cfg.languages.length * site.cfg.pages.length);
  for (const f of ['index.html', '404.html', 'robots.txt', '.htaccess', 'assets/css/styles.css', 'assets/js/main.js', 'assets/img/favicon.svg']) {
    assert.ok(site.files.includes(f), `missing ${f}`);
  }
  for (const p of site.pages) assert.ok(site.files.includes(p.file), `missing ${p.file}`);
});

test('T-02 required content exists in all three languages (FR-02..FR-07)', () => {
  for (const [lang, t] of Object.entries(site.T)) {
    assert.ok(t.education.items.length >= 2, `${lang}: education needs university + high school`);
    assert.ok(t.learning.subjects.length >= 1, `${lang}: subjects`);
    assert.ok(t.beyond.hobbies.length >= 1 && t.beyond.achievements.length >= 1 && t.beyond.activities.length >= 1, `${lang}: beyond`);
    assert.ok(t.projects.items.length >= 1, `${lang}: projects`);
    assert.ok(t.plans.items.length >= 1, `${lang}: plans`);
    assert.ok(t.privacy.items.length >= 3, `${lang}: privacy statement`);
    for (const key of ['name', 'headline', 'intro']) assert.ok(t.profile[key].length > 0, `${lang}: profile.${key}`);
  }
});

test('T-03 language files have identical structure; Kazakh and Russian UI strings are really translated (NFR-08)', () => {
  assert.deepEqual(checkParity(site.cfg, site.T), []);
  const uiSections = ['site', 'ui', 'nav', 'pages', 'form', 'privacy', 'accessibility', 'chooser', 'notFound'];
  const strings = (value, prefix = '') =>
    typeof value === 'string' ? [[prefix, value]] : Object.entries(value).flatMap(([k, v]) => strings(v, `${prefix}.${k}`));
  const kazakhOnly = /[ӘәҒғҚқҢңӨөҰұҮүҺһІі]/;
  for (const section of uiSections) {
    const en = Object.fromEntries(strings(site.T.en[section], section));
    for (const lang of ['kk', 'ru']) {
      for (const [key, value] of strings(site.T[lang][section], section)) {
        assert.match(value, /\p{Script=Cyrillic}/u, `${lang} ${key} has no Cyrillic text`);
        assert.notEqual(value, en[key], `${lang} ${key} is identical to English`);
      }
    }
    for (const [key, value] of strings(site.T.ru[section], section)) assert.doesNotMatch(value, kazakhOnly, `ru ${key} contains Kazakh-only letters`);
  }
  const kkText = JSON.stringify(site.T.kk.pages) + JSON.stringify(site.T.kk.form) + JSON.stringify(site.T.kk.privacy);
  assert.match(kkText, kazakhOnly, 'Kazakh text should contain Kazakh-specific letters');
});

test('T-04 every page declares language, UTF-8, unique title, description and hreflang alternates (FR-11)', () => {
  const publicUrl = (site.cfg.siteUrl || '').replace(/\/+$/, '');
  const titles = new Set();
  for (const p of site.pages) {
    assert.match(p.html, new RegExp(`<html lang="${p.lang}">`), `${p.file}: html lang`);
    assert.match(p.html, /<meta charset="utf-8">/, `${p.file}: charset`);
    const title = /<title>([^<]+)<\/title>/.exec(p.html)?.[1];
    assert.ok(title && title.length > 3, `${p.file}: title`);
    assert.ok(!titles.has(title), `${p.file}: duplicate title "${title}"`);
    titles.add(title);
    const description = findTags(p.html, 'meta').find((m) => m.attrs.name === 'description');
    assert.ok(description && description.attrs.content.length > 20, `${p.file}: description`);
    const alternates = findTags(p.html, 'link').filter((l) => l.attrs.rel === 'alternate');
    // With a public address every language is listed plus "x-default" (the language chooser); without one only the languages.
    const expected = [...site.cfg.languages.map((l) => l.code), ...(publicUrl ? ['x-default'] : [])];
    assert.deepEqual(alternates.map((l) => l.attrs.hreflang), expected, `${p.file}: hreflang alternates`);
    if (publicUrl) {
      for (const l of alternates) assert.ok(l.attrs.href.startsWith(`${publicUrl}/`), `${p.file}: alternate ${l.attrs.hreflang} is not on the public address`);
      const canonical = findTags(p.html, 'link').filter((l) => l.attrs.rel === 'canonical').map((l) => l.attrs.href);
      assert.deepEqual(canonical, [`${publicUrl}/${p.lang}/${site.fileFor(p.id)}`], `${p.file}: canonical`);
    }
  }
});

test('T-05 language switch on every page leads to the same page in the other languages (FR-08)', () => {
  for (const p of site.pages) {
    const nav = block(p.html, /<nav class="lang-switch"/, '</nav>');
    const links = findTags(nav, 'a');
    assert.equal(links.length, site.cfg.languages.length, `${p.file}: language links`);
    for (const l of links) {
      assert.equal(l.attrs.lang, l.attrs.hreflang);
      const target = path.posix.normalize(path.posix.join(path.posix.dirname(p.file), l.attrs.href));
      assert.equal(target, `${l.attrs.hreflang}/${site.fileFor(p.id)}`, `${p.file}: wrong target ${l.attrs.href}`);
      assert.ok(site.files.includes(target), `${p.file}: ${target} does not exist`);
    }
    const current = links.filter((l) => l.attrs['aria-current'] === 'true');
    assert.equal(current.length, 1);
    assert.equal(current[0].attrs.hreflang, p.lang);
  }
  // The "Read this site in" group on the home page must lead to the same targets (review finding R-10).
  for (const p of site.pages.filter((x) => x.id === 'home')) {
    const readIn = findTags(block(p.html, /<div class="read-in"/, '</div>'), 'a');
    assert.deepEqual(readIn.map((l) => l.attrs.href), site.cfg.languages.map((l) => `../${l.code}/index.html`), `${p.file}: read-in links`);
  }
});

test('T-06 same seven navigation links on every page, current page marked (FR-09, NFR-02)', () => {
  const expected = site.cfg.pages.map(site.fileFor);
  for (const p of site.pages) {
    const nav = block(p.html, /<nav id="site-nav"/, '</nav>');
    const links = findTags(nav, 'a');
    assert.deepEqual(links.map((l) => l.attrs.href), expected, `${p.file}: nav links`);
    const current = links.filter((l) => l.attrs['aria-current'] === 'page');
    assert.equal(current.length, 1, `${p.file}: aria-current count`);
    assert.equal(current[0].attrs.href, site.fileFor(p.id));
  }
});

test('T-07 internal links, resources and #anchors resolve (no broken links)', async () => {
  for (const file of allHtml()) {
    const html = await readText(path.join(site.out, file));
    const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
    const refs = [...findTags(html, 'a'), ...findTags(html, 'link'), ...findTags(html, 'script'), ...findTags(html, 'img')]
      .map((t) => t.attrs.href ?? t.attrs.src)
      .filter((v) => v && !/^(https?:|mailto:|data:)/.test(v));
    for (const ref of refs) {
      const [target, fragment] = ref.split('#');
      let resolved = file;
      if (target) resolved = target.startsWith('/') ? target.slice(1) : path.posix.normalize(path.posix.join(path.posix.dirname(file), target));
      assert.ok(site.files.includes(resolved), `${file}: broken reference ${ref}`);
      if (fragment && fragment !== 'top') {
        const targetHtml = resolved === file ? html : await readText(path.join(site.out, resolved));
        assert.ok(new RegExp(`\\sid="${fragment}"`).test(targetHtml), `${file}: missing anchor #${fragment} in ${resolved}`);
      }
    }
  }
});

test('T-08 accessibility markup: one h1, heading order, skip link, landmarks, labels, alt text (NFR-03)', () => {
  for (const p of site.pages) {
    const h = [...p.html.matchAll(/<h([1-6])[\s>]/g)].map((m) => Number(m[1]));
    assert.equal(h.filter((n) => n === 1).length, 1, `${p.file}: exactly one h1`);
    assert.equal(h[0], 1, `${p.file}: first heading must be h1`);
    h.forEach((n, i) => i && assert.ok(n <= h[i - 1] + 1, `${p.file}: heading level jumps h${h[i - 1]} -> h${n}`));
    assert.match(p.html, /<a class="skip-link" href="#main">/, `${p.file}: skip link`);
    assert.ok(p.html.indexOf('skip-link') < p.html.indexOf('<header'), `${p.file}: skip link must come first`);
    assert.equal(findTags(p.html, 'header').filter((h) => h.attrs.class === 'site-header').length, 1, `${p.file}: site header`);
    for (const tag of ['main', 'footer']) assert.equal(findTags(p.html, tag).length, 1, `${p.file}: <${tag}>`);
    for (const nav of findTags(p.html, 'nav')) assert.ok(nav.attrs['aria-label'], `${p.file}: <nav> without aria-label`);
    for (const img of findTags(p.html, 'img')) {
      assert.ok('alt' in img.attrs, `${p.file}: img without alt`);
      assert.ok(img.attrs.alt.length > 10, `${p.file}: alt text too short`);
      assert.ok(img.attrs.width && img.attrs.height, `${p.file}: img without dimensions (layout shift)`);
    }
    const labels = new Set([...p.html.matchAll(/<label[^>]*\sfor="([^"]+)"/g)].map((m) => m[1]));
    for (const tag of ['input', 'textarea', 'select']) {
      for (const c of findTags(p.html, tag)) assert.ok(labels.has(c.attrs.id), `${p.file}: ${tag}#${c.attrs.id} has no <label>`);
    }
    for (const b of p.html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)) {
      assert.ok(parseAttrs(b[1])['aria-label'] || stripTags(b[2]).length > 0, `${p.file}: button without accessible name`);
    }
    for (const t of findTags(p.html, 'a').concat(findTags(p.html, 'button'))) assert.ok(!('tabindex' in t.attrs) || Number(t.attrs.tabindex) <= 0, `${p.file}: positive tabindex`);
    const ids = new Set([...p.html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
    for (const m of p.html.matchAll(/aria-(?:labelledby|controls|describedby)="([^"]+)"/g)) {
      for (const id of m[1].split(/\s+/)) assert.ok(ids.has(id), `${p.file}: aria reference to missing id ${id}`);
    }
  }
});

test('T-09 colour contrast of design tokens meets WCAG AA in light and dark schemes (NFR-03)', async () => {
  const css = await readText(path.join(ROOT, 'src/assets/css/styles.css'));
  const { light, dark } = cssTokens(css);
  const text = [['ink', 'bg'], ['ink', 'surface'], ['ink-2', 'bg'], ['ink-2', 'surface'], ['ink-2', 'surface-2'], ['accent', 'bg'], ['accent', 'surface'], ['accent', 'accent-soft'], ['accent-ink', 'accent'], ['warm', 'bg'], ['warm', 'surface'], ['warm', 'warm-soft'], ['ink', 'warm-soft']];
  const ui = [['focus', 'bg'], ['focus', 'surface']];
  for (const [scheme, tokens] of [['light', light], ['dark', dark]]) {
    for (const [fg, bg] of text) assert.ok(contrast(tokens[fg], tokens[bg]) >= 4.5, `${scheme}: ${fg} on ${bg} = ${contrast(tokens[fg], tokens[bg]).toFixed(2)}`);
    for (const [fg, bg] of ui) assert.ok(contrast(tokens[fg], tokens[bg]) >= 3, `${scheme}: ${fg} on ${bg} (non-text)`);
  }
  assert.match(css, /:focus-visible\s*\{[^}]*outline:\s*3px/, 'visible focus indicator');
});

test('T-10 security: CSP on every page, only the hashed inline script, no inline styles/handlers, no third-party resources (NFR-05)', async () => {
  assert.equal(SNIPPET_HASH.length, 44);
  for (const file of allHtml().filter((f) => !f.startsWith('assets/'))) {
    const htmlText = await readText(path.join(site.out, file));
    const csp = findTags(htmlText, 'meta').find((m) => m.attrs['http-equiv'] === 'Content-Security-Policy')?.attrs.content;
    assert.ok(csp, `${file}: CSP meta tag`);
    assert.ok(csp.includes(`script-src 'self' 'sha256-${SNIPPET_HASH}'`), `${file}: CSP hash`);
    assert.ok(csp.includes("default-src 'none'") && csp.includes("object-src 'none'") && csp.includes("base-uri 'none'"), `${file}: CSP baseline`);
    const scripts = [...htmlText.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)];
    for (const [, attrText, body] of scripts) {
      const a = parseAttrs(attrText);
      if (a.src) assert.ok(!/^(https?:)?\/\//.test(a.src), `${file}: external script`);
      else assert.equal(body, JS_SNIPPET, `${file}: unexpected inline script`);
    }
    assert.doesNotMatch(htmlText, /\sstyle="/, `${file}: inline style attribute`);
    assert.doesNotMatch(htmlText, /\son[a-z]+="/i, `${file}: inline event handler`);
    assert.doesNotMatch(htmlText, /javascript:/i, `${file}: javascript: URL`);
    // canonical/alternate links are metadata that the browser never fetches, so they may name the site's own public address;
    // everything else that loads something must stay relative, and nothing may point to another host.
    const ownAddress = (site.cfg.siteUrl || '').replace(/\/+$/, '');
    for (const t of [...findTags(htmlText, 'link'), ...findTags(htmlText, 'script'), ...findTags(htmlText, 'img')]) {
      const url = t.attrs.href ?? t.attrs.src ?? '';
      const ownMetadata = ownAddress && ['canonical', 'alternate'].includes(t.attrs.rel) && (url === ownAddress || url.startsWith(`${ownAddress}/`));
      assert.ok(!/^(https?:)?\/\//.test(url) || ownMetadata, `${file}: third-party resource`);
    }
    for (const a of findTags(htmlText, 'a').filter((x) => /^https?:/.test(x.attrs.href ?? ''))) {
      assert.equal(a.attrs.rel, 'noopener noreferrer', `${file}: external link without rel`);
    }
  }
  return Promise.all(
    ['assets/js/main.js', 'assets/css/styles.css'].map(async (f) => {
      const src = await readText(path.join(site.out, f));
      assert.doesNotMatch(src, /https?:\/\/[a-z0-9-]+(\.[a-z0-9-]+)+/i, `${f}: hard-coded third-party origin`);
      assert.doesNotMatch(src, /\beval\s*\(|new Function\(|document\.write|innerHTML\s*=/, `${f}: unsafe API`);
    }),
  );
});

test('T-11 privacy: no e-mail, phone or ID numbers in the built site; e-mail only obfuscated; photo has no metadata (NFR-04)', async () => {
  for (const p of site.pages) {
    const visible = p.html.replace(/name@example\.com/g, '');
    assert.doesNotMatch(visible, /[\w.+-]+@[\w-]+\.[\w.-]+/, `${p.file}: plain e-mail address`);
    const readable = stripTags(visible); // visible text only: SVG path data is full of digits
    assert.deepEqual(phoneLike(readable), [], `${p.file}: phone-like number`);
    assert.doesNotMatch(readable, /\b\d{12}\b/, `${p.file}: 12-digit identifier`);
    assert.doesNotMatch(visible, /mailto:/, `${p.file}: mailto link in markup`);
  }
  const photo = site.cfg.photo && (await readFile(path.join(site.out, 'assets/img', site.cfg.photo.file)));
  if (photo) {
    const ascii = photo.toString('latin1');
    for (const marker of ['Exif', 'GPS', 'ns.adobe.com/xap', 'Photoshop']) assert.ok(!ascii.includes(marker), `photo contains ${marker} metadata`);
    assert.ok(photo.length < 100 * 1024, 'photo should stay below 100 KB');
  }
});

test('T-12 performance budget: HTML + CSS + JS below 100 KB gzip per page, no web fonts (NFR-06)', async () => {
  const gz = async (f) => zlib.gzipSync(await readFile(path.join(site.out, f))).length;
  const shared = (await gz('assets/css/styles.css')) + (await gz('assets/js/main.js'));
  for (const p of site.pages) {
    const total = shared + zlib.gzipSync(p.html).length;
    assert.ok(total < 100 * 1024, `${p.file}: ${(total / 1024).toFixed(1)} KB`);
    assert.ok(Buffer.byteLength(p.html) < 40 * 1024, `${p.file}: HTML too large`);
  }
  assert.ok(!site.files.some((f) => /\.(woff2?|ttf|otf)$/.test(f)), 'no web fonts shipped');
});

test('T-13 motion is progressive enhancement and disabled for reduced-motion users (FR-13)', async () => {
  const css = await readText(path.join(ROOT, 'src/assets/css/styles.css'));
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)[\s\S]*animation: none !important[\s\S]*transition: none !important/);
  const rest = stripAtBlocks(stripAtBlocks(css, '@media (prefers-reduced-motion: no-preference)'), '@media (prefers-reduced-motion: reduce)');
  assert.doesNotMatch(rest.replace(/transition:[^;]+;/g, ''), /animation:|@keyframes/, 'animations must live inside the no-preference block');
  const js = await readText(path.join(ROOT, 'src/assets/js/main.js'));
  assert.match(js, /prefers-reduced-motion: reduce/);
});

test('T-14 contact form markup: labelled fields, localized messages in every language, no server target (FR-10)', () => {
  for (const p of site.pages.filter((x) => x.id === 'contact')) {
    const form = findTags(p.html, 'form')[0];
    assert.ok(form, `${p.file}: form`);
    assert.ok('novalidate' in form.attrs && 'data-contact-form' in form.attrs);
    assert.ok(!('action' in form.attrs) && !('method' in form.attrs), 'form must not post anywhere');
    for (const key of ['data-msg-required', 'data-msg-email', 'data-msg-min', 'data-msg-max', 'data-msg-consent', 'data-msg-summary', 'data-msg-success', 'data-subject-default']) {
      assert.ok(form.attrs[key] && form.attrs[key].length > 3, `${p.file}: ${key}`);
    }
    const inputs = findTags(p.html, 'input').concat(findTags(p.html, 'textarea'));
    assert.deepEqual(inputs.map((i) => i.attrs.name).sort(), ['consent', 'email', 'message', 'name', 'subject']);
    assert.equal(inputs.find((i) => i.attrs.name === 'email').attrs.autocomplete, 'email');
    assert.ok(inputs.every((i) => i.attrs['aria-describedby']), `${p.file}: error association`);
  }
});

test('T-15 templating escapes untrusted text (XSS-safe by construction) (NFR-05)', () => {
  const evil = `<img src=x onerror=alert(1)> "quoted" & 'single'`;
  const out = String(html`<p title="${evil}">${evil}</p>`);
  assert.doesNotMatch(out, /<img/);
  assert.match(out, /&lt;img/);
  assert.match(out, /&quot;quoted&quot;/);
  assert.equal(esc(null), '');
  assert.equal(fill('Hi {name}, {missing}', { name: 'A' }), 'Hi A, {missing}');
});

test('T-16 release gate refuses placeholders, missing contact method and non-https site URL (maintainability)', () => {
  const cfg = { siteUrl: '', contact: { emailUser: 'x', emailDomain: 'example.com', links: [] } };
  const dirty = releaseProblems(cfg, { en: { a: 'TODO: fill me' } });
  assert.ok(dirty.some((p) => p.includes('placeholder')));
  assert.ok(dirty.some((p) => p.includes('contact method')));
  assert.ok(dirty.some((p) => p.includes('siteUrl')));
  const clean = releaseProblems({ siteUrl: 'https://example.org', contact: { emailUser: 'me', emailDomain: 'example.org', links: [] } }, { en: { a: 'done' } });
  assert.deepEqual(clean, []);
});

test('T-19 release gate also rejects non-https / scheme-less links; content gate checks the {name} token (R-03, R-06)', () => {
  const ok = { siteUrl: 'https://example.org', contact: { emailUser: 'me', emailDomain: 'example.org', links: [{ label: 'GitHub', url: 'https://github.com/me' }] } };
  const T = (url) => ({ en: { projects: { items: [{ links: [{ label: 'Repo', url }] }] }, pages: { home: { h1: 'Hi, I am {name}' } } } });
  assert.deepEqual(releaseProblems(ok, T('https://github.com/me/site')), []);
  for (const bad of ['github.com/me/site', 'http://github.com/me', 'javascript:alert(1)', '//evil.example/x', '', 'https://']) {
    assert.ok(releaseProblems(ok, T(bad)).some((p) => p.includes('absolute https')), `should reject "${bad}"`);
  }
  const badContact = { ...ok, contact: { ...ok.contact, links: [{ label: 'X', url: 'x.com/me' }] } };
  assert.ok(releaseProblems(badContact, T('https://github.com/me')).some((p) => p.includes('config.contact.links[0]')));
  assert.deepEqual(contentProblems(ok, T('https://a.example')), []);
  const missing = { en: { pages: { home: { h1: 'Hi!' } } } };
  const twice = { en: { pages: { home: { h1: '{name} and {name}' } } } };
  assert.equal(contentProblems(ok, missing).length, 1);
  assert.equal(contentProblems(ok, twice).length, 1);
});

test('T-20 print stylesheet reveals scroll-reveal content and drops screen-only controls (R-04)', async () => {
  const css = await readText(path.join(ROOT, 'src/assets/css/styles.css'));
  const print = /@media print\s*\{([\s\S]*)\}\s*$/.exec(css)?.[1] ?? '';
  assert.match(print, /\.will-reveal\s*\{[^}]*opacity:\s*1\s*!important/, 'will-reveal must be visible when printing');
  assert.match(print, /\.menu-btn[\s\S]*display:\s*none/);
});

test('T-21 the language chosen on the root chooser is remembered like the other switches (R-07)', async () => {
  const js = await readText(path.join(ROOT, 'src/assets/js/main.js'));
  assert.match(js, /\$\$\('[^']*\.chooser-card[^']*'\)/);
});

test('T-17 root language chooser and multilingual 404 page work without JavaScript (FR-08, FR-12)', async () => {
  const root = await readText(path.join(site.out, 'index.html'));
  assert.deepEqual(findTags(root, 'a').filter((a) => a.attrs.hreflang).map((a) => a.attrs.href), ['kk/index.html', 'ru/index.html', 'en/index.html']);
  const missing = await readText(path.join(site.out, '404.html'));
  for (const code of ['kk', 'ru', 'en']) {
    assert.match(missing, new RegExp(`href="/${code}/index.html"`));
    assert.match(missing, new RegExp(`lang="${code}"`));
  }
  assert.match(missing, /href="\/assets\/css\/styles\.css"/, '404 must use root-absolute asset URLs');
});

test('T-23 without a public address the pages carry relative hreflang links and no canonical, og:url, x-default or sitemap (FR-11)', async () => {
  // The other tests build the real configuration, which now has the public address. Working without an address is still the
  // documented quick start, so that mode is built from a copy of the sources with siteUrl emptied (the real files stay untouched).
  const root = await mkdtemp(path.join(os.tmpdir(), 'site-no-address-'));
  try {
    for (const rel of await listFiles(path.join(ROOT, 'src'))) {
      await mkdir(path.dirname(path.join(root, 'src', rel)), { recursive: true });
      await copyFile(path.join(ROOT, 'src', rel), path.join(root, 'src', rel));
    }
    await writeFile(path.join(root, 'site.config.json'), JSON.stringify({ ...site.cfg, siteUrl: '' }), 'utf8');
    const out = path.join(root, 'out');
    const built = await build({ root, out });
    assert.ok(!built.files.includes('sitemap.xml'), 'no sitemap without a public address');
    assert.doesNotMatch(await readText(path.join(out, 'robots.txt')), /Sitemap:/);
    for (const { code } of site.cfg.languages) {
      for (const id of site.cfg.pages) {
        const file = `${code}/${site.fileFor(id)}`;
        const htmlText = await readText(path.join(out, file));
        const links = findTags(htmlText, 'link');
        const alternates = links.filter((l) => l.attrs.rel === 'alternate');
        assert.deepEqual(alternates.map((l) => l.attrs.hreflang), site.cfg.languages.map((l) => l.code), `${file}: hreflang codes`);
        for (const l of alternates) assert.ok(l.attrs.href.startsWith('../'), `${file}: alternate ${l.attrs.hreflang} should be relative`);
        assert.equal(links.filter((l) => l.attrs.rel === 'canonical').length, 0, `${file}: canonical without an address`);
        assert.doesNotMatch(htmlText, /property="og:url"/, `${file}: og:url without an address`);
      }
    }
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
