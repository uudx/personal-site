// Page shell: <head>, header (brand, navigation, language switch), footer, plus the
// language-chooser root page and the multilingual 404 page.
import { createHash } from 'node:crypto';
import { html, raw, fill } from './html.mjs';
import { icon } from './icons.mjs';

// The only inline script on the site. Its hash is whitelisted in the CSP so that
// no other inline script can ever run. It marks the page as "JS available" before first paint.
export const JS_SNIPPET = "document.documentElement.classList.add('js')";
export const SNIPPET_HASH = createHash('sha256').update(JS_SNIPPET).digest('base64');

export const cspPolicy = ({ forHeader = false } = {}) =>
  [
    "default-src 'none'",
    `script-src 'self' 'sha256-${SNIPPET_HASH}'`,
    "style-src 'self'",
    "img-src 'self' data:",
    "font-src 'self'",
    "connect-src 'self'",
    "form-action 'self'",
    "base-uri 'none'",
    "object-src 'none'",
    ...(forHeader ? ["frame-ancestors 'none'"] : []),
  ].join('; ');

export const pageFile = (pageId) => (pageId === 'home' ? 'index.html' : `${pageId}.html`);

const stripSlash = (url) => url.replace(/\/+$/, '');

/** Common <html> document wrapper used by every generated page. */
function documentShell({ lang, title, description, head = '', base, release, bodyId = 'top', page, content }) {
  const body = html`<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${description}">
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#f7f4ee" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#101214" media="(prefers-color-scheme: dark)">
<meta http-equiv="Content-Security-Policy" content="${cspPolicy()}">
<meta name="referrer" content="strict-origin-when-cross-origin">
<link rel="icon" href="${base}assets/img/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="${base}assets/css/styles.css">
${head}
<script>${raw(JS_SNIPPET)}</script>
</head>
<body id="${bodyId}" data-page="${page}"${release ? html` data-https-upgrade` : ''}>
${content}
<script src="${base}assets/js/main.js" defer></script>
</body>
</html>
`;
  return String(body);
}

/** Regular content page inside /<lang>/ */
export function layout(ctx, { id, title, description, main }) {
  const { lang, t, cfg, release, built } = ctx;
  const name = t.profile.name;
  const current = cfg.languages.find((l) => l.code === lang);
  const others = cfg.languages.filter((l) => l.code !== lang);
  const absolute = (code) => (cfg.siteUrl ? `${stripSlash(cfg.siteUrl)}/${code}/${pageFile(id)}` : `../${code}/${pageFile(id)}`);

  const head = html`${cfg.languages.map((l) => html`<link rel="alternate" hreflang="${l.code}" href="${absolute(l.code)}">
`)}${cfg.siteUrl ? html`<link rel="alternate" hreflang="x-default" href="${stripSlash(cfg.siteUrl)}/">
<link rel="canonical" href="${absolute(lang)}">
<meta property="og:url" content="${absolute(lang)}">
` : ''}<meta property="og:type" content="website">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:locale" content="${current.locale}">
${others.map((l) => html`<meta property="og:locale:alternate" content="${l.locale}">
`)}`;

  const navItems = cfg.pages.map(
    (pid) => html`<li><a href="${pageFile(pid)}"${pid === id ? html` aria-current="page"` : ''}>${t.nav[pid]}</a></li>`,
  );
  const langItems = cfg.languages.map(
    (l) => html`<li><a href="../${l.code}/${pageFile(id)}" lang="${l.code}" hreflang="${l.code}"${l.code === lang ? html` aria-current="true"` : ''}>${l.short}<span class="visually-hidden"> — ${l.label}</span></a></li>`,
  );

  const content = html`<a class="skip-link" href="#main">${t.ui.skip}</a>
<header class="site-header">
  <div class="container header-inner">
    <a class="brand" href="index.html" aria-label="${fill(t.ui.homeLabel, { name })}">
      <span class="brand-mark" aria-hidden="true">${initialsOf(name)}</span>
      <span class="brand-name">${name}</span>
    </a>
    <nav class="lang-switch" aria-label="${t.ui.langNav}"><ul>${langItems}</ul></nav>
    <button class="menu-btn" type="button" aria-expanded="false" aria-controls="site-nav" data-open-label="${t.ui.menuOpen}" data-close-label="${t.ui.menuClose}" aria-label="${t.ui.menuOpen}">
      <span class="menu-icon menu-icon-open">${icon('menu')}</span><span class="menu-icon menu-icon-close">${icon('close')}</span><span class="menu-text" aria-hidden="true">${t.ui.menu}</span>
    </button>
    <nav id="site-nav" class="site-nav" aria-label="${t.ui.mainNav}"><ul>${navItems}</ul></nav>
  </div>
</header>
<main id="main" tabindex="-1">
${main}
</main>
<footer class="site-footer">
  <div class="container footer-inner">
    <div class="footer-about">
      <p class="footer-name">${name}</p>
      <p>${t.site.footerNote}</p>
    </div>
    <nav aria-label="${t.ui.footerNav}">
      <ul class="footer-links">
        <li><a href="contact.html#privacy">${t.privacy.title}</a></li>
        <li><a href="contact.html#accessibility">${t.accessibility.title}</a></li>
        <li><a href="#top">${t.site.backToTop}${icon('up')}</a></li>
      </ul>
    </nav>
    <p class="footer-meta">${t.site.updated} <time datetime="${built}">${built}</time> · ${fill(t.site.license, { name })}</p>
  </div>
</footer>`;

  return documentShell({ lang, title, description, head, base: '../', release, page: id, content });
}

/** Language chooser served at the site root (works without JavaScript). */
export function rootPage(cfg, T, { release }) {
  const def = T[cfg.defaultLanguage];
  const cards = cfg.languages.map((l) => {
    const t = T[l.code];
    return html`<li><a class="chooser-card" href="${l.code}/index.html" lang="${l.code}" hreflang="${l.code}">
      <span class="chooser-code" aria-hidden="true">${l.short}</span>
      <span class="chooser-body"><span class="chooser-label">${l.label}</span><span class="chooser-hint">${t.chooser.title}</span></span>
      ${icon('arrow')}
    </a></li>`;
  });
  const content = html`<main id="main" class="container chooser" tabindex="-1">
  <p class="eyebrow">${def.profile.name}</p>
  <h1>Қазақша · Русский · English</h1>
  <ul class="chooser-list">${cards}</ul>
  <p class="chooser-note">${cfg.languages.map((l, i) => html`${i ? ' · ' : ''}<span lang="${l.code}">${T[l.code].chooser.hint}</span>`)}</p>
</main>`;
  return documentShell({
    lang: 'en',
    title: `${def.profile.name} — Қазақша · Русский · English`,
    description: cfg.languages.map((l) => T[l.code].chooser.hint).join(' '),
    base: '',
    release,
    page: 'chooser',
    content,
  });
}

/** Multilingual 404 page (assets use root-absolute paths because it is served from any URL depth). */
export function notFoundPage(cfg, T, { release }) {
  const def = T[cfg.defaultLanguage];
  const blocks = cfg.languages.map((l) => {
    const t = T[l.code];
    return html`<section class="card notfound-card" lang="${l.code}" aria-labelledby="nf-${l.code}">
      <h2 id="nf-${l.code}" class="h3">${t.notFound.title}</h2>
      <p>${t.notFound.text}</p>
      <a class="btn btn-ghost" href="/${l.code}/index.html">${t.notFound.home}${icon('arrow')}</a>
    </section>`;
  });
  const content = html`<main id="main" class="container notfound" tabindex="-1">
  <p class="eyebrow">404</p>
  <h1 lang="en">Page not found</h1>
  <div class="card-grid">${blocks}</div>
</main>`;
  return documentShell({
    lang: 'en',
    title: `404 — ${def.profile.name}`,
    description: def.notFound.text,
    base: '/',
    release,
    page: 'notfound',
    content,
  });
}

/** Up to two initials from a display name (ignores the dev-only "TODO:" marker). */
export function initialsOf(name) {
  const words = String(name)
    .replace(/^TODO:?\s*/i, '')
    .split(/[\s\-.]+/)
    .filter((w) => /^\p{L}/u.test(w));
  const letters = words.slice(0, 2).map((w) => Array.from(w)[0].toUpperCase());
  return letters.join('') || '·';
}
