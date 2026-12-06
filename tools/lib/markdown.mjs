// Small Markdown -> HTML converter for the project documentation (no npm packages).
// Supports: headings, paragraphs, bullet/numbered lists (nested), tables, fenced code,
// block quotes, images (as figures), links, **bold**, *italic*, `code`, horizontal rules and
// the directive <!-- pagebreak -->. Raw HTML in the source is always escaped.
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const slug = (text) =>
  text
    .toLowerCase()
    .replace(/<[^>]+>/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '');

const safeUrl = (url) => (/^(https?:|mailto:|#|\.{0,2}\/|[\w@%.\-/]+$)/i.test(url.trim()) && !/^javascript:/i.test(url.trim()) ? esc(url.trim()) : '#');

export function inline(text, { resolveImage = (s) => s } = {}) {
  const codes = [];
  let s = String(text).replace(/`([^`]+)`/g, (_, code) => {
    codes.push(`<code>${esc(code)}</code>`);
    return `\u0000${codes.length - 1}\u0000`;
  });
  s = esc(s);
  s = s.replace(/&lt;br\s*\/?&gt;/g, '<br>');
  s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+&quot;([^&]*)&quot;)?\)/g, (_, alt, src) => `<img src="${esc(resolveImage(src.replace(/&amp;/g, '&')))}" alt="${alt}">`);
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, url) => `<a href="${safeUrl(url.replace(/&amp;/g, '&'))}">${label}</a>`);
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/(^|[\s(>])\*([^*\s][^*]*)\*(?=[\s).,;:!?<]|$)/g, '$1<em>$2</em>');
  s = s.replace(/(^|[\s(>])_([^_\s][^_]*)_(?=[\s).,;:!?<]|$)/g, '$1<em>$2</em>');
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => codes[Number(i)]);
}

const splitRow = (line) =>
  line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split(/(?<!\\)\|/)
    .map((c) => c.replace(/\\\|/g, '|').trim());

const isTableSep = (line) => line.includes('-') && line.includes('|') && /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/.test(line);
const listMatch = (line) => /^(\s*)([-*]|\d+\.)\s+(.*)$/.exec(line);

export function renderMarkdown(source, options = {}) {
  const lines = String(source).replace(/\r\n?/g, '\n').split('\n');
  const out = [];
  const inl = (t) => inline(t, options);
  let i = 0;

  const renderList = (startIndent) => {
    const first = listMatch(lines[i]);
    const ordered = /\d/.test(first[2]);
    const tag = ordered ? 'ol' : 'ul';
    let html = `<${tag}>`;
    while (i < lines.length) {
      const m = listMatch(lines[i]);
      if (!m) break;
      const indent = m[1].length;
      if (indent < startIndent) break;
      if (indent > startIndent) {
        html = html.replace(/<\/li>$/, '') + renderList(indent) + '</li>';
        continue;
      }
      let item = m[3];
      i += 1;
      while (i < lines.length && lines[i].trim() && !listMatch(lines[i]) && /^\s{2,}\S/.test(lines[i])) {
        item += ` ${lines[i].trim()}`;
        i += 1;
      }
      html += `<li>${inl(item)}</li>`;
    }
    return `${html}</${tag}>`;
  };

  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i += 1;
      continue;
    }
    if (/^<!--\s*pagebreak\s*-->/.test(line)) {
      out.push('<div class="pagebreak"></div>');
      i += 1;
      continue;
    }
    const fence = /^```(\S*)\s*$/.exec(line);
    if (fence) {
      const body = [];
      i += 1;
      while (i < lines.length && !/^```\s*$/.test(lines[i])) body.push(lines[i++]);
      i += 1;
      out.push(`<pre class="code"${fence[1] ? ` data-lang="${esc(fence[1])}"` : ''}><code>${esc(body.join('\n'))}</code></pre>`);
      continue;
    }
    const h = /^(#{1,4})\s+(.*?)\s*#*\s*$/.exec(line);
    if (h) {
      const level = h[1].length;
      out.push(`<h${level} id="${slug(h[2])}">${inl(h[2])}</h${level}>`);
      i += 1;
      continue;
    }
    if (/^\s*(-{3,}|\*{3,})\s*$/.test(line)) {
      out.push('<hr>');
      i += 1;
      continue;
    }
    if (line.trim().startsWith('|') && i + 1 < lines.length && isTableSep(lines[i + 1])) {
      const head = splitRow(line);
      const align = splitRow(lines[i + 1]).map((c) => (/^:-+:$/.test(c) ? 'center' : /-:$/.test(c) ? 'right' : ''));
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) rows.push(splitRow(lines[i++]));
      const cell = (tagName, text, k) => `<${tagName}${align[k] ? ` style="text-align:${align[k]}"` : ''}>${inl(text)}</${tagName}>`;
      out.push(
        `<table><thead><tr>${head.map((c, k) => cell('th', c, k)).join('')}</tr></thead><tbody>${rows
          .map((r) => `<tr>${head.map((_, k) => cell('td', r[k] ?? '', k)).join('')}</tr>`)
          .join('')}</tbody></table>`,
      );
      continue;
    }
    if (/^>\s?/.test(line)) {
      const body = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) body.push(lines[i++].replace(/^>\s?/, ''));
      out.push(`<blockquote>${renderMarkdown(body.join('\n'), options)}</blockquote>`);
      continue;
    }
    const lm = listMatch(line);
    if (lm) {
      out.push(renderList(lm[1].length));
      continue;
    }
    const para = [];
    while (i < lines.length && lines[i].trim() && !/^(#{1,4}\s|```|>\s?|\s*(-{3,}|\*{3,})\s*$|<!--)/.test(lines[i]) && !listMatch(lines[i]) && !(lines[i].trim().startsWith('|') && isTableSep(lines[i + 1] || ''))) {
      para.push(lines[i++]);
    }
    const text = para.join('\n');
    const img = /^!\[([^\]]*)\]\(([^)\s]+)\)$/.exec(text.trim());
    if (img) out.push(`<figure><img src="${esc(options.resolveImage ? options.resolveImage(img[2]) : img[2])}" alt="${esc(img[1])}"><figcaption>${inl(img[1])}</figcaption></figure>`);
    else out.push(`<p>${inl(text.replace(/ {2,}\n|\\\n/g, '<br>\n').replace(/\n/g, ' '))}</p>`);
  }
  return out.join('\n');
}
