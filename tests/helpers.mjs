// Shared helpers for the automated test-suite (Node's built-in test runner, no dependencies).
import { readFile, readdir, mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from '../build.mjs';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const readText = (file) => readFile(file, 'utf8');
export const readJson = async (file) => JSON.parse((await readText(file)).replace(/^\p{Cf}/u, '')); // \p{Cf} includes the byte-order mark U+FEFF

/** Build the site into a throw-away folder. */
export async function buildToTemp(options = {}) {
  const out = await mkdtemp(path.join(os.tmpdir(), 'site-test-'));
  const result = await build({ root: ROOT, out, ...options });
  return { out, result, cleanup: () => rm(out, { recursive: true, force: true }) };
}

export async function listFiles(dir, base = dir) {
  const files = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await listFiles(full, base)));
    else files.push(path.relative(base, full).split(path.sep).join('/'));
  }
  return files;
}

export const unesc = (s) =>
  s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

export function parseAttrs(source = '') {
  const out = {};
  for (const m of source.matchAll(/([^\s=\/]+)(?:="([^"]*)")?/g)) out[m[1]] = unesc(m[2] ?? '');
  return out;
}

/** All start tags with the given name: [{ attrs, raw, index }]. */
export function findTags(html, name) {
  return [...html.matchAll(new RegExp(`<${name}(\\s[^>]*)?>`, 'gi'))].map((m) => ({
    attrs: parseAttrs(m[1] || ''),
    raw: m[0],
    index: m.index,
  }));
}

export const stripTags = (html) =>
  unesc(html.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();

/** First element block matched by a regex that ends at the given closing tag. */
export function block(html, startPattern, closeTag) {
  const start = html.search(startPattern);
  if (start < 0) return '';
  const end = html.indexOf(closeTag, start);
  return html.slice(start, end + closeTag.length);
}

// --- colour contrast (WCAG 2.x formula) ----------------------------------------------------------
const channel = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
export const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => channel(parseInt(hex.slice(i, i + 2), 16) / 255));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

export function cssTokens(css) {
  const blocks = [...css.matchAll(/:root\s*\{([^}]*)\}/g)].map((m) => m[1]);
  const read = (src) => Object.fromEntries([...src.matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{6})\s*;/g)].map((m) => [m[1], m[2]]));
  const light = read(blocks[0]);
  const dark = { ...light, ...read(blocks[1]) };
  return { light, dark };
}

/** Remove every `header { ... }` block (brace matched) from a CSS string. */
export function stripAtBlocks(css, header) {
  let out = '';
  let i = 0;
  for (;;) {
    const start = css.indexOf(header, i);
    if (start < 0) return out + css.slice(i);
    out += css.slice(i, start);
    let depth = 0;
    let j = css.indexOf('{', start);
    for (; j < css.length; j += 1) {
      if (css[j] === '{') depth += 1;
      else if (css[j] === '}' && (depth -= 1) === 0) {
        j += 1;
        break;
      }
    }
    i = j;
  }
}
