#!/usr/bin/env node
// Generates the design diagrams from ONE model each, in two forms (no npm packages):
//   docs/diagrams/<name>.mmd  editable Mermaid source (the deliverable required by Task 3)
//   docs/diagrams/<name>.svg  rendering used in the PDF report, drawn from the same model
// plus low-fidelity wireframes (docs/diagrams/wireframe-*.svg).
// Usage: node tools/make-diagrams.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'docs', 'diagrams');
mkdirSync(OUT, { recursive: true });

const X = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const FONT = 'font-family="Segoe UI, Roboto, Arial, sans-serif"';
const C = { ink: '#1f2933', mute: '#52606d', line: '#7b8794', box: '#eef6f4', boxLine: '#0f766e', warm: '#fdf1e7', warmLine: '#c2410c', grey: '#f1f3f5', group: '#fafafa' };

const text = (x, y, lines, { size = 13, anchor = 'middle', weight = 400, fill = C.ink, lh = 16 } = {}) => {
  const arr = String(lines).split('\n');
  const y0 = y - ((arr.length - 1) * lh) / 2;
  return `<text x="${x}" y="${y0}" text-anchor="${anchor}" font-size="${size}" font-weight="${weight}" fill="${fill}" ${FONT}>${arr
    .map((l, i) => `<tspan x="${x}" dy="${i === 0 ? 0 : lh}">${X(l)}</tspan>`)
    .join('')}</text>`;
};

const svgWrap = (w, h, body, title) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${X(title)}">\n<title>${X(title)}</title>\n<defs><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${C.line}"/></marker></defs>\n<rect width="${w}" height="${h}" fill="#ffffff"/>\n${body}\n</svg>\n`;

// ---------------------------------------------------------------------------------------------
// Flowchart model (sitemap, components)
// ---------------------------------------------------------------------------------------------
function flowchart(model) {
  // Edges may end at a group (subgraph) as well as at a node.
  const nodes = { ...Object.fromEntries((model.groups || []).map((g) => [g.id, g])), ...Object.fromEntries(model.nodes.map((n) => [n.id, n])) };
  // Mermaid
  const lines = [`flowchart ${model.direction || 'TD'}`];
  const grouped = new Set();
  for (const g of model.groups || []) {
    lines.push(`  subgraph ${g.id}["${g.label.replace(/\n/g, '<br/>')}"]`);
    for (const n of model.nodes.filter((x) => x.group === g.id)) {
      lines.push(`    ${n.id}["${n.label.replace(/\n/g, '<br/>')}"]`);
      grouped.add(n.id);
    }
    lines.push('  end');
  }
  for (const n of model.nodes.filter((x) => !grouped.has(x.id))) lines.push(`  ${n.id}["${n.label.replace(/\n/g, '<br/>')}"]`);
  for (const e of model.edges) lines.push(`  ${e.from} ${e.dashed ? '-.->' : '-->'}${e.label ? `|${e.label}|` : ''} ${e.to}`);
  const mermaid = `${lines.join('\n')}\n`;

  // SVG
  const clip = (n, tx, ty) => {
    const cx = n.x + n.w / 2;
    const cy = n.y + n.h / 2;
    const dx = tx - cx;
    const dy = ty - cy;
    const s = Math.min(dx === 0 ? Infinity : n.w / 2 / Math.abs(dx), dy === 0 ? Infinity : n.h / 2 / Math.abs(dy));
    return [cx + dx * s, cy + dy * s];
  };
  let body = '';
  for (const g of model.groups || []) {
    body += `<rect x="${g.x}" y="${g.y}" width="${g.w}" height="${g.h}" rx="10" fill="${C.group}" stroke="${C.line}" stroke-dasharray="6 4"/>`;
    body += text(g.x + 12, g.y + 18, g.label.replace(/\n/g, ' '), { size: 12, anchor: 'start', weight: 600, fill: C.mute });
  }
  for (const e of model.edges) {
    const a = nodes[e.from];
    const b = nodes[e.to];
    const [x1, y1] = clip(a, b.x + b.w / 2, b.y + b.h / 2);
    const [x2, y2] = clip(b, a.x + a.w / 2, a.y + a.h / 2);
    body += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${C.line}" stroke-width="1.5"${e.dashed ? ' stroke-dasharray="5 4"' : ''} marker-end="url(#arrow)"/>`;
    if (e.label) {
      const mx = (x1 + x2) / 2;
      const my = (y1 + y2) / 2;
      const w = e.label.length * 6.4 + 10;
      body += `<rect x="${(mx - w / 2).toFixed(1)}" y="${(my - 9).toFixed(1)}" width="${w.toFixed(1)}" height="18" rx="4" fill="#fff" opacity="0.95"/>`;
      body += text(mx.toFixed(1), (my + 4).toFixed(1), e.label, { size: 11, fill: C.mute });
    }
  }
  for (const n of model.nodes) {
    const warm = n.kind === 'warm';
    body += `<rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="${n.kind === 'round' ? n.h / 2 : 8}" fill="${warm ? C.warm : C.box}" stroke="${warm ? C.warmLine : C.boxLine}" stroke-width="1.5"/>`;
    body += text(n.x + n.w / 2, n.y + n.h / 2 + 4, n.label, { size: 12.5 });
  }
  return { mermaid, svg: svgWrap(model.width, model.height, body, model.title) };
}

// ---------------------------------------------------------------------------------------------
// Sequence model
// ---------------------------------------------------------------------------------------------
function sequence(model) {
  const ids = model.participants.map((p) => p.id);
  const lines = ['sequenceDiagram'];
  for (const p of model.participants) lines.push(`  participant ${p.id} as ${p.label}`);
  for (const m of model.steps) {
    if (m.note) lines.push(`  Note over ${m.over}: ${m.note.replace(/\n/g, '<br/>')}`);
    else lines.push(`  ${m.from}${m.ret ? '-->>' : '->>'}${m.to}: ${m.text.replace(/\n/g, '<br/>')}`);
  }
  const mermaid = `${lines.join('\n')}\n`;

  const gap = model.gap || 250;
  const left = 110;
  const xs = Object.fromEntries(ids.map((id, i) => [id, left + i * gap]));
  const width = left * 2 + (ids.length - 1) * gap;
  const top = 100;
  const step = 52;
  const height = top + model.steps.length * step + 40;
  let body = '';
  for (const p of model.participants) {
    body += `<line x1="${xs[p.id]}" y1="56" x2="${xs[p.id]}" y2="${height - 16}" stroke="${C.line}" stroke-dasharray="5 5"/>`;
    body += `<rect x="${xs[p.id] - 78}" y="16" width="156" height="40" rx="8" fill="${C.box}" stroke="${C.boxLine}" stroke-width="1.5"/>`;
    body += text(xs[p.id], 40, p.label, { size: 13, weight: 600 });
  }
  model.steps.forEach((m, i) => {
    const y = top + i * step;
    if (m.note) {
      const over = [].concat(m.over.split(',').map((s) => s.trim()));
      const x1 = Math.min(...over.map((o) => xs[o])) - 70;
      const x2 = Math.max(...over.map((o) => xs[o])) + 70;
      const lc = m.note.split('\n').length;
      body += `<rect x="${x1}" y="${y - 14}" width="${x2 - x1}" height="${12 + lc * 16}" rx="6" fill="${C.warm}" stroke="${C.warmLine}"/>`;
      body += text((x1 + x2) / 2, y - 14 + 6 + (lc * 16) / 2 + 1, m.note, { size: 12 });
      return;
    }
    const x1 = xs[m.from];
    const x2 = xs[m.to];
    if (m.from === m.to) {
      body += `<path d="M${x1} ${y} h46 v24 h-46" fill="none" stroke="${C.line}" stroke-width="1.5" marker-end="url(#arrow)"/>`;
      body += text(x1 + 54, y + 10, m.text, { size: 12, anchor: 'start' });
    } else {
      body += `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="${C.line}" stroke-width="1.5"${m.ret ? ' stroke-dasharray="6 4"' : ''} marker-end="url(#arrow)"/>`;
      body += text((x1 + x2) / 2, y - 8 - (m.text.split('\n').length - 1) * 8, m.text, { size: 12, fill: C.ink });
    }
  });
  return { mermaid, svg: svgWrap(width, height, body, model.title) };
}

// ---------------------------------------------------------------------------------------------
// Models
// ---------------------------------------------------------------------------------------------
const sitemap = flowchart({
  title: 'Sitemap: language chooser, three language folders with identical pages, 404',
  direction: 'TD',
  width: 900,
  height: 430,
  nodes: [
    { id: 'root', label: 'index.html\nlanguage chooser (no JS needed)', x: 320, y: 16, w: 260, h: 50, kind: 'warm' },
    { id: 'nf', label: '404.html\nmultilingual error page', x: 650, y: 16, w: 220, h: 50, kind: 'warm' },
    { id: 'kk', label: '/kk/  Қазақша', x: 110, y: 130, w: 170, h: 44, kind: 'round' },
    { id: 'ru', label: '/ru/  Русский', x: 365, y: 130, w: 170, h: 44, kind: 'round' },
    { id: 'en', label: '/en/  English', x: 620, y: 130, w: 170, h: 44, kind: 'round' },
    { id: 'home', label: 'Home\nindex.html', x: 36, y: 262, w: 106, h: 48, group: 'pages' },
    { id: 'edu', label: 'Education\neducation.html', x: 150, y: 262, w: 106, h: 48, group: 'pages' },
    { id: 'learn', label: 'Learning\nlearning.html', x: 264, y: 262, w: 106, h: 48, group: 'pages' },
    { id: 'beyond', label: 'Beyond class\nbeyond.html', x: 378, y: 262, w: 106, h: 48, group: 'pages' },
    { id: 'proj', label: 'Projects\nprojects.html', x: 492, y: 262, w: 106, h: 48, group: 'pages' },
    { id: 'plans', label: 'Plans\nplans.html', x: 606, y: 262, w: 106, h: 48, group: 'pages' },
    { id: 'contact', label: 'Contact\ncontact.html', x: 720, y: 262, w: 106, h: 48, group: 'pages' },
    { id: 'priv', label: 'Privacy statement\n(section of contact)', x: 560, y: 366, w: 160, h: 44, kind: 'warm' },
    { id: 'a11y', label: 'Accessibility note\n(section of contact)', x: 730, y: 366, w: 160, h: 44, kind: 'warm' },
  ],
  groups: [{ id: 'pages', label: 'The same seven pages exist in each language folder (identical file names)', x: 20, y: 214, w: 822, h: 112 }],
  edges: [
    { from: 'root', to: 'kk' },
    { from: 'root', to: 'ru' },
    { from: 'root', to: 'en' },
    { from: 'kk', to: 'pages' },
    { from: 'ru', to: 'pages' },
    { from: 'en', to: 'pages' },
    { from: 'contact', to: 'priv' },
    { from: 'contact', to: 'a11y' },
  ],
});

const components = flowchart({
  title: 'Component diagram: build time, static hosting and browser run time',
  direction: 'LR',
  width: 1070,
  height: 430,
  nodes: [
    { id: 'content', label: 'src/content\nkk.json  ru.json  en.json', x: 24, y: 60, w: 170, h: 54, group: 'src' },
    { id: 'config', label: 'site.config.json\npages, languages, contact', x: 24, y: 140, w: 170, h: 54, group: 'src' },
    { id: 'templates', label: 'src/templates\nlayout, pages, html, icons', x: 24, y: 220, w: 170, h: 54, group: 'src' },
    { id: 'assets', label: 'src/assets + static\nCSS, JS, images, .htaccess', x: 24, y: 300, w: 170, h: 54, group: 'src' },
    { id: 'build', label: 'build.mjs\nparity + release gate', x: 285, y: 170, w: 150, h: 60, kind: 'warm' },
    { id: 'tests', label: 'tests/ (node --test)\n24 automated checks', x: 285, y: 330, w: 150, h: 54, kind: 'warm' },
    { id: 'dist', label: 'dist/\n33 static files', x: 520, y: 170, w: 120, h: 60 },
    { id: 'host', label: 'Apache static host\nHTTPS, headers, 404', x: 700, y: 60, w: 170, h: 60, group: 'run' },
    { id: 'pages', label: 'Pre-rendered pages\nkk / ru / en', x: 700, y: 170, w: 170, h: 54, group: 'run' },
    { id: 'js', label: 'main.js (optional)\nmenu, filter, form', x: 700, y: 250, w: 170, h: 54, group: 'run' },
    { id: 'store', label: 'localStorage\nlanguage only', x: 700, y: 350, w: 160, h: 48, group: 'run' },
    { id: 'mail', label: "Visitor's mail app\nmailto: draft", x: 880, y: 350, w: 160, h: 48, group: 'run' },
  ],
  groups: [
    { id: 'src', label: 'Source (single source of truth)', x: 8, y: 30, w: 202, h: 340 },
    { id: 'run', label: 'Run time (visitor browser + host)', x: 684, y: 30, w: 376, h: 384 },
  ],
  edges: [
    { from: 'content', to: 'build' },
    { from: 'config', to: 'build' },
    { from: 'templates', to: 'build' },
    { from: 'assets', to: 'build' },
    { from: 'build', to: 'dist', label: 'writes' },
    { from: 'tests', to: 'dist', label: 'verify', dashed: true },
    { from: 'dist', to: 'host', label: 'upload (FTP)' },
    { from: 'host', to: 'pages', label: 'serves' },
    { from: 'pages', to: 'js', label: 'loads' },
    { from: 'js', to: 'store', label: 'remember lang' },
    { from: 'js', to: 'mail', label: 'opens' },
  ],
});

const seqLang = sequence({
  title: 'Sequence: first visit, automatic language choice and manual language switch',
  gap: 270,
  participants: [
    { id: 'V', label: 'Visitor' },
    { id: 'B', label: 'Browser (page + main.js)' },
    { id: 'H', label: 'Static host' },
  ],
  steps: [
    { from: 'V', to: 'B', text: 'open the site address' },
    { from: 'B', to: 'H', text: 'GET /' },
    { from: 'H', to: 'B', text: 'index.html (language chooser)', ret: true },
    { from: 'B', to: 'B', text: 'read saved language, else navigator.languages' },
    { from: 'B', to: 'H', text: 'GET /ru/index.html (location.replace)' },
    { from: 'H', to: 'B', text: 'pre-rendered Russian page', ret: true },
    { from: 'V', to: 'B', text: 'click KK in the language switch' },
    { from: 'B', to: 'B', text: 'save lang=kk in localStorage' },
    { from: 'B', to: 'H', text: 'GET /kk/index.html (same page id)' },
    { from: 'H', to: 'B', text: 'pre-rendered Kazakh page', ret: true },
    { note: 'Without JavaScript the chooser and the switch are plain links: nothing is lost, only the memory.', over: 'V, H' },
  ],
});

const seqContact = sequence({
  title: 'Sequence: contact form builds a mail draft locally',
  gap: 270,
  participants: [
    { id: 'V', label: 'Visitor' },
    { id: 'P', label: 'Contact page + main.js' },
    { id: 'M', label: "Visitor's mail app" },
  ],
  steps: [
    { from: 'V', to: 'P', text: 'fill in the form, press\n"Create email draft"' },
    { from: 'P', to: 'P', text: 'validate lengths, e-mail pattern, consent' },
    { from: 'P', to: 'V', text: 'invalid: localized errors, focus first field', ret: true },
    { from: 'P', to: 'P', text: 'decode obfuscated address (base64)' },
    { from: 'P', to: 'M', text: 'open mailto: draft (subject, body)' },
    { from: 'M', to: 'V', text: 'draft shown, visitor sends it', ret: true },
    { note: 'No request leaves the page and nothing is stored on the website.', over: 'V, M' },
  ],
});

for (const [name, d] of Object.entries({ sitemap, components, 'sequence-language': seqLang, 'sequence-contact': seqContact })) {
  writeFileSync(path.join(OUT, `${name}.mmd`), d.mermaid);
  writeFileSync(path.join(OUT, `${name}.svg`), d.svg);
}

// ---------------------------------------------------------------------------------------------
// Low-fidelity wireframes
// ---------------------------------------------------------------------------------------------
const wf = {
  box: (x, y, w, h, label = '', o = {}) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${o.r ?? 6}" fill="${o.fill ?? '#fff'}" stroke="${o.stroke ?? '#9aa5b1'}" stroke-width="1.5"${o.dash ? ' stroke-dasharray="6 4"' : ''}/>${label ? text(x + w / 2, y + h / 2 + 4, label, { size: o.size ?? 12, fill: o.fill === '#d9dee3' ? C.ink : C.mute, weight: o.weight ?? 400 }) : ''}`,
  lines: (x, y, w, n, gap = 12) => Array.from({ length: n }, (_, i) => `<rect x="${x}" y="${y + i * gap}" width="${i === n - 1 ? w * 0.6 : w}" height="6" rx="3" fill="#cbd2d9"/>`).join(''),
  image: (x, y, w, h, label) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${Math.min(w, h) / 2.2}" fill="#e4e7eb" stroke="#9aa5b1" stroke-width="1.5"/><line x1="${x + 20}" y1="${y + h - 20}" x2="${x + w - 20}" y2="${y + 40}" stroke="#cbd2d9"/><line x1="${x + 20}" y1="${y + 40}" x2="${x + w - 20}" y2="${y + h - 20}" stroke="#cbd2d9"/>${text(x + w / 2, y + h / 2, label, { size: 12 })}`,
};

function desktopWireframe() {
  let b = '';
  b += wf.box(10, 10, 880, 56, '', { fill: '#fafafa' });
  b += wf.box(26, 22, 32, 32, 'NA', { fill: '#d9dee3', r: 8 }) + text(70, 43, 'Name', { size: 13, anchor: 'start', weight: 600 });
  ['Home', 'Education', 'Learning', 'Beyond', 'Projects', 'Plans', 'Contact'].forEach((l, i) => (b += text(250 + i * 74, 43, l, { size: 12, fill: C.mute })));
  b += wf.box(790, 24, 88, 28, 'KK | RU | EN', { r: 14, size: 11 });
  b += text(26, 96, '1  header: brand, 7 navigation links, language switch (always visible)', { size: 11, anchor: 'start', fill: C.warmLine });
  b += text(40, 130, 'PERSONAL WEBSITE', { size: 11, anchor: 'start', weight: 700, fill: C.mute });
  b += wf.box(40, 142, 420, 58, 'Hi, I am <Name>  (h1)', { fill: '#fff', stroke: '#fff', size: 22, weight: 700 });
  b += wf.lines(40, 224, 400, 3) + wf.box(40, 276, 150, 36, 'Primary button', { fill: '#d9dee3', r: 18 }) + wf.box(204, 276, 120, 36, 'Contact', { r: 18 });
  b += wf.box(40, 330, 360, 30, 'Read this site in: Қазақша | Русский | English', { r: 15, size: 11 });
  b += wf.image(560, 112, 280, 330, 'portrait\n(arch shape)');
  b += text(26, 462, '2  hero: introduction, calls to action, second language selector, portrait', { size: 11, anchor: 'start', fill: C.warmLine });
  b += text(40, 496, 'At a glance', { size: 15, anchor: 'start', weight: 700 });
  [0, 1, 2, 3].forEach((i) => (b += wf.box(40 + i * 212, 510, 200, 80, '') + wf.lines(54 + i * 212, 526, 170, 3, 14)));
  b += text(40, 620, 'Explore the site', { size: 15, anchor: 'start', weight: 700 });
  [0, 1, 2, 3, 4, 5].forEach((i) => (b += wf.box(40 + (i % 3) * 282, 634 + Math.floor(i / 3) * 96, 270, 84, ['Education', 'Learning', 'Beyond class', 'Projects', 'Plans', 'Contact'][i], { size: 12 })));
  b += text(26, 842, '3  content cards (one per page), revealed on scroll unless reduced motion is requested', { size: 11, anchor: 'start', fill: C.warmLine });
  b += wf.box(10, 856, 880, 70, '', { fill: '#f1f3f5' }) + text(30, 882, 'footer: name, note, Privacy statement, Accessibility, Back to top, updated date, licence', { size: 11, anchor: 'start' });
  return svgWrap(900, 940, b, 'Low-fidelity wireframe, desktop (1280 px) home page');
}

function phone(x, open) {
  let b = '';
  b += wf.box(x, 10, 300, 640, '', { r: 28, stroke: '#52606d' });
  b += wf.box(x + 12, 24, 276, 48, '', { fill: '#fafafa' }) + wf.box(x + 22, 32, 30, 30, 'NA', { fill: '#d9dee3', r: 8 });
  b += wf.box(x + 92, 34, 100, 26, 'KK | RU | EN', { r: 13, size: 10 }) + wf.box(x + 210, 34, 66, 26, open ? 'X Menu' : '= Menu', { r: 13, size: 10, fill: open ? '#d9dee3' : '#fff' });
  if (open) {
    ['Home', 'Education', 'Learning', 'Beyond class', 'Projects', 'Plans', 'Contact'].forEach((l, i) => (b += wf.box(x + 22, 82 + i * 38, 256, 32, l, { size: 12, fill: i === 0 ? '#d9dee3' : '#fff', r: 16 })));
    b += wf.lines(x + 22, 370, 256, 3) + wf.box(x + 22, 430, 256, 90, 'content continues below the open menu', { dash: true, size: 11 });
  } else {
    b += text(x + 22, 104, 'PERSONAL WEBSITE', { size: 10, anchor: 'start', weight: 700, fill: C.mute });
    b += wf.box(x + 22, 114, 256, 64, 'Hi, I am <Name>', { stroke: '#fff', size: 20, weight: 700 }) + wf.lines(x + 22, 196, 256, 3);
    b += wf.box(x + 22, 252, 256, 34, 'Primary button', { fill: '#d9dee3', r: 17 }) + wf.box(x + 22, 296, 256, 34, 'Contact', { r: 17 });
    b += wf.box(x + 22, 344, 256, 30, 'Read this site in: KK | RU | EN', { r: 15, size: 10 });
    b += wf.image(x + 60, 390, 180, 220, 'portrait');
  }
  return b;
}
function mobileWireframe() {
  let b = phone(30, false) + phone(370, true);
  b += text(180, 676, 'collapsed header: logo, language switch, menu button', { size: 11, fill: C.warmLine });
  b += text(520, 676, 'menu open: one column, 44 px rows, Esc closes', { size: 11, fill: C.warmLine });
  b += text(350, 700, 'Single column. Cards stack. All controls are at least 24 x 24 px (target 44 px).', { size: 11, fill: C.mute });
  return svgWrap(700, 716, b, 'Low-fidelity wireframe, mobile (375 px): home page, menu closed and open');
}
writeFileSync(path.join(OUT, 'wireframe-desktop.svg'), desktopWireframe());
writeFileSync(path.join(OUT, 'wireframe-mobile.svg'), mobileWireframe());
console.log('Diagrams written to docs/diagrams: sitemap, components, sequence-language, sequence-contact (.mmd + .svg), wireframe-desktop.svg, wireframe-mobile.svg');
