// Tiny HTML templating helper: everything interpolated is escaped unless it was
// produced by html`...` itself or wrapped in raw(). XSS-safe by construction.

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ESC[c]);

class Raw {
  constructor(text) {
    this.text = text;
  }
  toString() {
    return this.text;
  }
}

export const raw = (text) => new Raw(text);

const render = (value) => {
  if (value instanceof Raw) return value.text;
  if (Array.isArray(value)) return value.map(render).join('');
  if (value === null || value === undefined || value === false) return '';
  return esc(value);
};

export const html = (strings, ...values) =>
  raw(strings.reduce((out, chunk, i) => out + chunk + (i < values.length ? render(values[i]) : ''), ''));

/** Replace {placeholders} in a content string. */
export const fill = (text, vars = {}) =>
  String(text).replace(/\{(\w+)\}/g, (match, key) => (key in vars ? vars[key] : match));
