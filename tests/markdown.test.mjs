// T-22: the documentation converter must be correct and must never let raw HTML through.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderMarkdown, inline } from '../tools/lib/markdown.mjs';

test('T-22 markdown: headings, lists, tables, code, figures', () => {
  const html = renderMarkdown(
    ['# Title', '', 'Text with **bold**, *em*, `a<b` and [link](https://example.org).', '', '- one', '  - nested', '- two', '', '1. first', '2. second', '', '| A | B |', '|---|:-:|', '| x | `y` |', '', '```js', 'const a = "<b>";', '```', '', '![A figure](img/a.svg)'].join('\n'),
  );
  assert.match(html, /<h1 id="title">Title<\/h1>/);
  assert.match(html, /<strong>bold<\/strong>/);
  assert.match(html, /<em>em<\/em>/);
  assert.match(html, /<code>a&lt;b<\/code>/);
  assert.match(html, /<a href="https:\/\/example\.org">link<\/a>/);
  assert.match(html, /<ul><li>one<ul><li>nested<\/li><\/ul><\/li><li>two<\/li><\/ul>/);
  assert.match(html, /<ol><li>first<\/li><li>second<\/li><\/ol>/);
  assert.match(html, /<table><thead><tr><th>A<\/th><th style="text-align:center">B<\/th>/);
  assert.match(html, /<pre class="code" data-lang="js"><code>const a = &quot;&lt;b&gt;&quot;;<\/code><\/pre>/);
  assert.match(html, /<figure><img src="img\/a\.svg" alt="A figure"><figcaption>A figure<\/figcaption><\/figure>/);
});

test('T-22 markdown: raw HTML and javascript: links are neutralised', () => {
  const html = renderMarkdown('<script>alert(1)</script> [x](javascript:alert(1)) <img src=x onerror=alert(1)>');
  assert.doesNotMatch(html, /<script|<img /);
  assert.match(html, /&lt;script&gt;/);
  assert.match(html, /<a href="#">x<\/a>/);
  assert.equal(inline('a <br> b'), 'a <br> b');
});
