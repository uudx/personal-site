#!/usr/bin/env node
// Static site generator (zero dependencies).
//   node build.mjs            -> dist/ (development build, TODO markers allowed)
//   node build.mjs --release  -> dist/ but fails if any TODO / placeholder is left
import { readFile, writeFile, mkdir, rm, readdir, copyFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { layout, rootPage, notFoundPage, pageFile, cspPolicy } from './src/templates/layout.mjs';
import { pages } from './src/templates/pages.mjs';
import { fill } from './src/templates/html.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
// Windows editors sometimes prepend a byte-order mark; JSON.parse rejects it, so strip it.
const readJson = async (file) => JSON.parse((await readFile(file, 'utf8')).replace(/^\p{Cf}/u, '')); // \p{Cf} includes the byte-order mark U+FEFF

/** Recursively list "path -> kind" for structural comparison of content files. */
export function shapeOf(value, prefix = '') {
  if (Array.isArray(value)) {
    return [`${prefix}[]#${value.length}`, ...value.flatMap((v, i) => shapeOf(v, `${prefix}[${i}]`))];
  }
  if (value && typeof value === 'object') {
    return Object.keys(value)
      .sort()
      .flatMap((k) => shapeOf(value[k], prefix ? `${prefix}.${k}` : k));
  }
  return [`${prefix}:${typeof value}`];
}

/** Every language file must have exactly the same structure as the default language. */
export function checkParity(cfg, T) {
  const base = cfg.defaultLanguage;
  const reference = new Set(shapeOf(T[base]));
  const problems = [];
  for (const { code } of cfg.languages) {
    if (code === base) continue;
    const own = new Set(shapeOf(T[code]));
    for (const s of reference) if (!own.has(s)) problems.push(`${code}: missing ${s}`);
    for (const s of own) if (!reference.has(s)) problems.push(`${code}: extra ${s}`);
  }
  return problems;
}

/** Find strings that still contain the TODO marker (also in the config). */
export function findTodos(value, prefix = '') {
  if (typeof value === 'string') return /TODO/.test(value) ? [`${prefix}: ${value.slice(0, 60)}`] : [];
  if (Array.isArray(value)) return value.flatMap((v, i) => findTodos(v, `${prefix}[${i}]`));
  if (value && typeof value === 'object') return Object.entries(value).flatMap(([k, v]) => findTodos(v, prefix ? `${prefix}.${k}` : k));
  return [];
}

/** Every external link the owner configured (contact links and project links). */
export function collectLinks(cfg, T) {
  const links = (cfg.contact.links || []).map((l, i) => [`config.contact.links[${i}]`, l.url]);
  for (const [code, t] of Object.entries(T)) {
    ((t.projects && t.projects.items) || []).forEach((item, i) =>
      (item.links || []).forEach((l, j) => links.push([`${code}.projects.items[${i}].links[${j}]`, l.url])),
    );
  }
  return links;
}

/** Content rules that hold for every build (not only releases). */
export function contentProblems(cfg, T) {
  const problems = [];
  for (const [code, t] of Object.entries(T)) {
    const count = (t.pages.home.h1.match(/\{name\}/g) || []).length;
    if (count !== 1) problems.push(`${code}: pages.home.h1 must contain {name} exactly once (found ${count})`);
  }
  return problems;
}

export function releaseProblems(cfg, T) {
  const problems = [];
  for (const [code, t] of Object.entries(T)) for (const todo of findTodos(t, code)) problems.push(`placeholder left: ${todo}`);
  for (const todo of findTodos(cfg, 'config')) problems.push(`placeholder left: ${todo}`);
  for (const [where, url] of collectLinks(cfg, T)) {
    if (!/^https:\/\/[^\s/]+\.[^\s/]+/.test(String(url || ''))) problems.push(`link must be an absolute https:// URL: ${where} = "${url}"`);
  }
  const { emailUser, emailDomain, links } = cfg.contact;
  const hasEmail = emailUser && emailDomain && emailDomain !== 'example.com';
  if (!hasEmail && !(links && links.length)) problems.push('no contact method configured (email or links)');
  if (!/^https:\/\//.test(cfg.siteUrl || '')) problems.push('siteUrl must be the public https:// address (needed for canonical, hreflang, sitemap)');
  return problems;
}

async function copyDir(from, to, written) {
  await mkdir(to, { recursive: true });
  for (const entry of await readdir(from, { withFileTypes: true })) {
    const src = path.join(from, entry.name);
    const dest = path.join(to, entry.name);
    if (entry.isDirectory()) await copyDir(src, dest, written);
    else {
      await copyFile(src, dest);
      written.push(dest);
    }
  }
}

const sitemap = (cfg) => {
  const base = cfg.siteUrl.replace(/\/+$/, '');
  const urls = cfg.languages.flatMap((l) =>
    cfg.pages.map((pid) => {
      const alts = cfg.languages
        .map((a) => `    <xhtml:link rel="alternate" hreflang="${a.code}" href="${base}/${a.code}/${pageFile(pid)}"/>`)
        .join('\n');
      return `  <url>\n    <loc>${base}/${l.code}/${pageFile(pid)}</loc>\n${alts}\n  </url>`;
    }),
  );
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`;
};

export async function build({ root = ROOT, out = path.join(root, 'dist'), release = false, now = new Date() } = {}) {
  const cfg = await readJson(path.join(root, 'site.config.json'));
  const T = {};
  for (const { code } of cfg.languages) T[code] = await readJson(path.join(root, 'src', 'content', `${code}.json`));

  const parity = checkParity(cfg, T);
  if (parity.length) throw new Error(`Content files differ between languages:\n${parity.join('\n')}`);
  const content = contentProblems(cfg, T);
  if (content.length) throw new Error(`Content problems:\n${content.join('\n')}`);
  if (cfg.photo) {
    try {
      await readFile(path.join(root, 'src', 'assets', 'img', cfg.photo.file));
    } catch {
      throw new Error(`site.config.json: photo file "${cfg.photo.file}" not found in src/assets/img (remove "photo" to use the monogram)`);
    }
  }
  const todos = [...Object.entries(T).flatMap(([c, t]) => findTodos(t, c)), ...findTodos(cfg, 'config')];
  if (release) {
    const problems = releaseProblems(cfg, T);
    if (problems.length) throw new Error(`Release build refused:\n- ${problems.join('\n- ')}`);
  }

  // Local calendar date (not UTC) so the footer shows the day the owner actually built the site.
  const pad = (n) => String(n).padStart(2, '0');
  const built = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const written = [];
  const put = async (rel, text) => {
    const file = path.join(out, rel);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, text, 'utf8');
    written.push(file);
  };

  await rm(out, { recursive: true, force: true });
  await mkdir(out, { recursive: true });

  for (const { code } of cfg.languages) {
    const ctx = { lang: code, t: T[code], cfg, release, built };
    for (const id of cfg.pages) {
      const p = T[code].pages[id];
      const name = T[code].profile.name;
      const title = id === 'home' ? `${name} — ${p.title}` : `${p.title} — ${name}`;
      const description = fill(p.description, { name });
      await put(`${code}/${pageFile(id)}`, layout(ctx, { id, title, description, main: pages[id](ctx) }));
    }
  }
  await put('index.html', rootPage(cfg, T, { release }));
  await put('404.html', notFoundPage(cfg, T, { release }));

  await copyDir(path.join(root, 'src', 'assets'), path.join(out, 'assets'), written);
  // Directory listings are disabled by giving every asset folder an index file.
  for (const dir of ['assets', 'assets/css', 'assets/js', 'assets/img']) {
    await put(`${dir}/index.html`, '<!doctype html>\n<html lang="en"><meta charset="utf-8"><title>Not a page</title><p>Not a page.</p></html>\n');
  }

  const htaccess = await readFile(path.join(root, 'src', 'static', '.htaccess'), 'utf8');
  await put('.htaccess', htaccess.replace('{{CSP}}', () => cspPolicy({ forHeader: true })));
  const robots = ['User-agent: *', 'Allow: /', cfg.siteUrl ? `Sitemap: ${cfg.siteUrl.replace(/\/+$/, '')}/sitemap.xml` : ''].filter(Boolean).join('\n');
  await put('robots.txt', `${robots}\n`);
  if (cfg.siteUrl) await put('sitemap.xml', sitemap(cfg));

  return { out, files: written.map((f) => path.relative(out, f).split(path.sep).join('/')), todos, built };
}

const invokedDirectly = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (invokedDirectly) {
  const release = process.argv.includes('--release');
  build({ release })
    .then(({ files, todos }) => {
      console.log(`Built ${files.length} files into dist/${release ? ' (release)' : ''}`);
      if (todos.length) console.log(`Note: ${todos.length} TODO placeholder(s) still in content (release build will refuse them).`);
    })
    .catch((err) => {
      console.error(err.message);
      process.exitCode = 1;
    });
}
