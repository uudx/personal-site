#!/usr/bin/env node
// Builds the submission package from the Markdown documentation (no npm packages):
//   submission/01_Report.pdf       docs/00-cover.md + docs/01..08-*.md
//   submission/03_AI_Evidence.pdf  docs/ai-log/*.md
//   submission/04_Demo.txt         URL, commit, limitations
//   submission/02_Source.zip       `git archive` of the committed source (backup + source link fallback)
// Test results in the documents are NOT typed by hand: {{result:T-05}} tokens are filled from a
// real run of the automated suite (node:test) and from docs/evidence/*.json.
// Usage: node tools/build-docs.mjs [--no-zip]
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync, rmSync, mkdtempSync, statSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { run } from 'node:test';
import { ensureWebSocket, launch } from './lib/browser.mjs';
import { renderMarkdown } from './lib/markdown.mjs';
import { build } from '../build.mjs';

ensureWebSocket();

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DOCS = path.join(ROOT, 'docs');
const OUT = path.join(ROOT, 'submission');
const BUILD = path.join(DOCS, '_build');
mkdirSync(OUT, { recursive: true });
mkdirSync(BUILD, { recursive: true });

const git = (...args) => spawnSync('git', args, { cwd: ROOT, encoding: 'utf8' }).stdout.trim();
const readJson = (file, fallback) => (existsSync(file) ? JSON.parse(readFileSync(file, 'utf8').replace(/^\p{Cf}/u, '')) : fallback);
const cfg = readJson(path.join(ROOT, 'site.config.json'), {});

// --- 1. run the automated tests for real ---------------------------------------------------------
console.log('Running automated tests ...');
const testFiles = readdirSync(path.join(ROOT, 'tests')).filter((f) => f.endsWith('.test.mjs')).map((f) => path.join(ROOT, 'tests', f));
const tests = [];
for await (const event of run({ files: testFiles, concurrency: false })) {
  if (event.type === 'test:pass' || event.type === 'test:fail') {
    if (event.data.nesting > 0 || !/^T-\d+/.test(event.data.name)) continue;
    tests.push({ name: event.data.name, pass: event.type === 'test:pass', ms: Math.round(event.data.details.duration_ms * 10) / 10 });
  }
}
const byId = {};
for (const t of tests) {
  const id = /^(T-\d+)/.exec(t.name)[1];
  (byId[id] ||= []).push(t);
}
const idResult = (id) => (byId[id] ? (byId[id].every((t) => t.pass) ? 'PASS' : 'FAIL') : 'NOT RUN');
const passed = tests.filter((t) => t.pass).length;
console.log(`  ${passed}/${tests.length} automated tests passed`);

// --- 2. evidence files -------------------------------------------------------------------------------
const manual = readJson(path.join(DOCS, 'evidence', 'manual-tests.json'), { tests: [] }).tests;
const browserRuns = {};
for (const [key, file] of [['edge', 'browser-check-edge.json'], ['chrome', 'browser-check-chrome.json'], ['launch', path.join('..', 'launch', 'browser-check.json')]]) {
  const data = readJson(path.join(DOCS, 'evidence', 'dev', file), null);
  if (data) browserRuns[key] = data;
}

// Facts about the upload (written from the real upload output); the launch date in the package comes from here, not from a template.
const deployment = readJson(path.join(DOCS, 'evidence', 'launch', 'deployment.json'), null);

function resolveResult(arg) {
  const [id, where] = arg.split('@');
  if (where) {
    const run = browserRuns[where];
    const g = run && run.groups[id];
    if (!g) return 'NOT RUN';
    return `${g.failed ? 'FAIL' : 'PASS'} (${g.passed}/${g.total})`;
  }
  if (/^T-/.test(id)) return idResult(id);
  const m = manual.find((x) => x.id === id);
  return m ? m.result : 'NOT RUN';
}

// --- 3. facts used by the documents ------------------------------------------------------------------
const dirty = git('status', '--porcelain', '--', '.', ':!submission', ':!docs/_build').length > 0;
const commit = git('rev-parse', 'HEAD');
const probe = await build({ out: mkdtempSync(path.join(os.tmpdir(), 'docs-probe-')) });
// The repository link is read from the real `origin` remote, so the package never shows an address that was typed by hand.
const origin = git('remote', 'get-url', 'origin');
const repoUrl = /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+$/.test(origin) ? origin.replace(/\.git$/, '') : '';
const openItems = [];
if (probe.todos.length) openItems.push(`${probe.todos.length} placeholder (TODO) texts in the content files: personal facts still to be filled in by the owner`);
if (!/^https:\/\//.test(cfg.siteUrl || '')) openItems.push('site not deployed yet: no public HTTPS URL in site.config.json');
if (/^https:\/\//.test(cfg.siteUrl || '') && !deployment) openItems.push('upload not recorded: docs/evidence/launch/deployment.json is missing');
if (!repoUrl) openItems.push('source code not published yet: no GitHub "origin" remote in the repository');
for (const m of manual.filter((x) => x.result === 'PENDING')) openItems.push(`${m.id} ${m.title}: pending`);
if (dirty) openItems.push('uncommitted changes in the repository: commit before generating the final package');

// Dates are written in the owner's LOCAL time with the time zone: a UTC date can differ from the local one after
// midnight, and a deadline is judged by the local clock (an earlier version printed the UTC date and looked a day early).
const now = new Date();
const two = (n) => String(n).padStart(2, '0');
const localDate = `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
const offsetMin = -now.getTimezoneOffset();
const zone = `UTC${offsetMin < 0 ? '-' : '+'}${Math.floor(Math.abs(offsetMin) / 60)}${Math.abs(offsetMin) % 60 ? `:${two(Math.abs(offsetMin) % 60)}` : ''}`;

const meta = {
  commit,
  commitShort: commit.slice(0, 7),
  branch: git('rev-parse', '--abbrev-ref', 'HEAD'),
  tag: git('describe', '--tags', '--exact-match') || '(none yet)',
  dirty: dirty ? ' (+ uncommitted changes)' : '',
  date: localDate,
  dateTime: `${localDate} ${two(now.getHours())}:${two(now.getMinutes())} (${zone})`,
  siteUrl: /^https:\/\//.test(cfg.siteUrl || '') ? cfg.siteUrl : 'NOT DEPLOYED YET',
  repoUrl: repoUrl || 'NOT PUBLISHED YET',
  launch: deployment ? deployment.uploadedAt : 'NOT UPLOADED YET',
  launchResult: deployment ? deployment.result : 'not uploaded yet',
  testsTotal: String(tests.length),
  testsPassed: String(passed),
  node: process.version,
  commits: git('rev-list', '--count', 'HEAD'),
};

function screens(set) {
  const dir = path.join(DOCS, 'evidence', set);
  const manifest = readJson(path.join(dir, 'manifest.json'), null);
  if (!manifest) return '_No screenshots captured yet for this set._';
  return manifest.shots
    .map((s) => `![${s.lang.toUpperCase()} ${s.page}${s.note ? ` (${s.note})` : ''}, ${s.viewport} wide, ${s.scheme} scheme](evidence/${set}/${s.file})`)
    .join('\n\n');
}

function expandTokens(md, baseDir) {
  return md
    .replace(/\{\{include:([^}]+)\}\}/g, (_, rel) => {
      const file = path.join(baseDir, rel);
      const lang = { '.mmd': 'mermaid', '.mjs': 'js', '.json': 'json', '.htaccess': 'apache' }[path.extname(file)] || '';
      return `\`\`\`${lang}\n${readFileSync(file, 'utf8').replace(/\s+$/, '')}\n\`\`\``;
    })
    .replace(/\{\{result:([^}]+)\}\}/g, (_, arg) => resolveResult(arg))
    .replace(/\{\{all:([^}]+)\}\}/g, (_, list) => {
      const rs = list.split(',').map((s) => resolveResult(s.trim()));
      const pass = rs.filter((r) => r.startsWith('PASS')).length;
      const fail = rs.filter((r) => r.startsWith('FAIL')).length;
      const rest = rs.length - pass - fail;
      if (fail) return `FAIL (${fail} of ${rs.length} failed)`;
      return rest ? `PENDING (${pass} of ${rs.length} passed, ${rest} not run yet)` : `PASS (${pass}/${rs.length})`;
    })
    .replace(/\{\{meta:(\w+)\}\}/g, (_, key) => meta[key] ?? `(unknown ${key})`)
    .replace(/\{\{status\}\}/g, () => (openItems.length ? openItems.map((i) => `- ${i}`).join('\n') : '- none: package complete'))
    .replace(/\{\{screens:(\w+)\}\}/g, (_, set) => screens(set))
    .replace(/\{\{gitlog\}\}/g, () =>
      ['| Commit | Date | Message |', '|---|---|---|', ...git('log', '--reverse', '--format=%h|%ad|%s', '--date=short').split('\n').map((l) => { const [h, d, ...s] = l.split('|'); return `| \`${h}\` | ${d} | ${s.join('|').replace(/\|/g, '/')} |`; })].join('\n'),
    )
    .replace(/\{\{testtable\}\}/g, () =>
      ['| ID | Test | Result | ms |', '|---|---|---|---|', ...tests.map((t) => `| ${/^(T-\d+)/.exec(t.name)[1]} | ${t.name.replace(/^T-\d+\s*/, '').replace(/\|/g, '/')} | ${t.pass ? 'PASS' : 'FAIL'} | ${t.ms} |`)].join('\n'),
    );
}

// --- 4. HTML + PDF -----------------------------------------------------------------------------------
const CSS = `
@page { size: A4; margin: 17mm 15mm 19mm 15mm; }
* { box-sizing: border-box; }
body { font: 10pt/1.45 "Segoe UI", "Helvetica Neue", Arial, sans-serif; color: #1f2933; margin: 0; }
h1 { font-size: 19pt; margin: 0 0 8pt; padding-bottom: 4pt; border-bottom: 2px solid #0f766e; break-before: page; break-after: avoid; }
section.doc:first-child h1 { break-before: auto; }
h2 { font-size: 13.5pt; margin: 16pt 0 5pt; color: #0b4f4a; break-after: avoid; }
h3 { font-size: 11pt; margin: 12pt 0 4pt; break-after: avoid; }
h4 { font-size: 10pt; margin: 10pt 0 3pt; break-after: avoid; }
p { margin: 0 0 6pt; orphans: 3; widows: 3; }
ul, ol { margin: 0 0 6pt; padding-left: 18pt; }
li { margin: 1pt 0; }
code { font: 8.8pt Consolas, "Courier New", monospace; background: #eef1f4; padding: 0 2px; border-radius: 3px; overflow-wrap: anywhere; }
pre.code { background: #f4f6f8; border: 1px solid #d9dee3; border-radius: 4px; padding: 5pt 7pt; margin: 4pt 0 8pt; font: 7.9pt/1.35 Consolas, "Courier New", monospace; white-space: pre-wrap; overflow-wrap: anywhere; }
pre.code code { background: none; padding: 0; font: inherit; }
table { border-collapse: collapse; width: 100%; margin: 4pt 0 9pt; font-size: 8.4pt; }
th, td { border: 1px solid #cbd2d9; padding: 2.5pt 4pt; vertical-align: top; text-align: left; overflow-wrap: break-word; }
td code, th code { overflow-wrap: anywhere; }
th { background: #e6f2f0; }
thead { display: table-header-group; }
tr { break-inside: avoid; }
td.res-pass { color: #0b6b3a; font-weight: 600; }
td.res-fail { color: #b42318; font-weight: 700; }
td.res-pending { color: #9a5b00; font-weight: 600; }
figure { margin: 6pt 0 9pt; text-align: center; break-inside: avoid; }
figure img { max-width: 100%; max-height: 205mm; border: 1px solid #d9dee3; }
figcaption { font-size: 8.4pt; color: #52606d; margin-top: 2pt; }
blockquote { margin: 4pt 0 8pt; padding: 4pt 9pt; border-left: 3px solid #c2410c; background: #fdf1e7; }
blockquote p:last-child { margin-bottom: 0; }
hr { border: 0; border-top: 1px solid #cbd2d9; margin: 10pt 0; }
a { color: #0b5a8a; text-decoration: none; overflow-wrap: anywhere; }
.pagebreak { break-after: page; }
`;

const markPassFail = (html) =>
  html
    .replace(/<td>(PASS)([^<]*)<\/td>/g, '<td class="res-pass">$1$2</td>')
    .replace(/<td>(FAIL)([^<]*)<\/td>/g, '<td class="res-fail">$1$2</td>')
    .replace(/<td>(PENDING|NOT RUN)([^<]*)<\/td>/g, '<td class="res-pending">$1$2</td>');

function htmlFor(files, title) {
  const sections = files.map((file) => {
    const md = expandTokens(readFileSync(file, 'utf8'), path.dirname(file));
    const body = renderMarkdown(md, { resolveImage: (src) => (/^(https?:|data:)/.test(src) ? src : pathToFileURL(path.resolve(path.dirname(file), src)).href) });
    return `<section class="doc">${markPassFail(body)}</section>`;
  });
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${title}</title><style>${CSS}</style></head><body>${sections.join('\n')}</body></html>`;
}

const mdFiles = (dir, pattern) => readdirSync(dir).filter((f) => pattern.test(f)).sort().map((f) => path.join(dir, f));
const reportFiles = [path.join(DOCS, '00-cover.md'), ...mdFiles(DOCS, /^0[1-8]-.*\.md$/)].filter(existsSync);
const aiFiles = [...mdFiles(path.join(DOCS, 'ai-log'), /^\d\d-.*\.md$/), ...mdFiles(path.join(DOCS, 'ai-log'), /^E-\d+.*\.md$/)];

const browser = await launch();
async function pdf(files, name, title, footer) {
  const htmlFile = path.join(BUILD, `${name}.html`);
  writeFileSync(htmlFile, htmlFor(files, title));
  const page = await browser.newPage({ width: 794, height: 1123 });
  await page.goto(pathToFileURL(htmlFile).href);
  await new Promise((r) => setTimeout(r, 800));
  const target = path.join(OUT, name);
  await page.pdf(target, {
    displayHeaderFooter: true,
    headerTemplate: '<span></span>',
    footerTemplate: `<div style="font-size:8px;color:#52606d;width:100%;padding:0 15mm;display:flex;justify-content:space-between;font-family:Segoe UI,Arial,sans-serif"><span>${footer}</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>`,
  });
  await page.close();
  const pages = (readFileSync(target, 'latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
  console.log(`  ${path.relative(ROOT, target)}  ${Math.round(statSync(target).size / 1024)} KB, ${pages} pages`);
}

try {
  console.log('Rendering PDFs ...');
  await pdf(reportFiles, '01_Report.pdf', 'TSIS #01 Report', 'Software Engineering - TSIS #01 - Amambay Nurzhan - Report');
  if (aiFiles.length) await pdf(aiFiles, '03_AI_Evidence.pdf', 'TSIS #01 AI Evidence', 'Software Engineering - TSIS #01 - Amambay Nurzhan - AI evidence');
} finally {
  await browser.close();
}

// --- 5. 04_Demo.txt and source archive ----------------------------------------------------------------
const limitations = existsSync(path.join(DOCS, 'known-limitations.txt')) ? readFileSync(path.join(DOCS, 'known-limitations.txt'), 'utf8').trim() : '- (none recorded)';
const demo = `Software Engineering - TSIS #01 - Amambay Nurzhan
=====================================================

Public HTTPS URL : ${meta.siteUrl}
Final commit     : ${meta.commit}${meta.dirty}
Branch / tag     : ${meta.branch} / ${meta.tag}
Repository link  : ${repoUrl || '(not published yet; the committed source is in 02_Source.zip)'}
Launch date      : ${meta.launch}${deployment ? ` - ${meta.launchResult}` : ''}
Login            : none. The site has no authentication and no private area, so there are no test credentials.
Vibe-coding tool : Claude Code (Anthropic) with model Claude Sonnet 5.5 (claude-sonnet-5-5), used through the Claude desktop app
Languages        : Kazakh (kk), Russian (ru), English (en); UTF-8; pre-rendered pages /kk/ /ru/ /en/
Automated tests  : ${meta.testsPassed} of ${meta.testsTotal} passed on ${meta.date} (node --test tests/, Node ${meta.node})

Open items at generation time
${openItems.length ? openItems.map((i) => `  * ${i}`).join('\n') : '  * none'}

Known limitations
${limitations}

No passwords, tokens or personal account details are contained in this package.
`;
writeFileSync(path.join(OUT, '04_Demo.txt'), demo);
console.log('  submission/04_Demo.txt');

if (!process.argv.includes('--no-zip')) {
  const zip = path.join(OUT, '02_Source.zip');
  rmSync(zip, { force: true });
  const r = spawnSync('git', ['archive', '--format=zip', '-o', zip, 'HEAD'], { cwd: ROOT, encoding: 'utf8' });
  console.log(r.status === 0 ? `  submission/02_Source.zip  ${Math.round(statSync(zip).size / 1024)} KB (git archive of ${meta.commitShort})` : `  zip failed: ${r.stderr}`);
}
if (openItems.length) console.log(`\nOpen items (${openItems.length}):\n${openItems.map((i) => `  - ${i}`).join('\n')}`);
