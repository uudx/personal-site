/* Progressive enhancement for the personal site. Every feature degrades gracefully:
   without JavaScript all content is still readable and navigable. No third-party code. */
(() => {
  'use strict';

  const doc = document;
  const root = doc.documentElement;
  const $ = (selector, scope = doc) => scope.querySelector(selector);
  const $$ = (selector, scope = doc) => Array.from(scope.querySelectorAll(selector));

  // Storage may be blocked (private mode, disabled cookies): never let that break the page.
  const store = {
    get(key) {
      try {
        return localStorage.getItem(key);
      } catch {
        return null;
      }
    },
    set(key, value) {
      try {
        localStorage.setItem(key, value);
      } catch {
        /* ignore */
      }
    },
  };

  const LANGS = ['kk', 'ru', 'en'];

  // 1. HTTPS upgrade (release builds only; the hosting may not redirect on its own) ----------
  if (doc.body.hasAttribute('data-https-upgrade') && location.protocol === 'http:') {
    location.replace(`https://${location.host}${location.pathname}${location.search}${location.hash}`);
    return;
  }

  // 2. Language: remember the choice, and route the root chooser page ------------------------
  $$('.lang-switch a, .read-in a, .chooser-card').forEach((link) => {
    link.addEventListener('click', () => {
      const code = link.getAttribute('hreflang');
      if (LANGS.includes(code)) store.set('lang', code);
    });
  });

  if (doc.body.dataset.page === 'chooser' && !location.search.includes('choose')) {
    const stored = store.get('lang');
    const detected = (navigator.languages || [navigator.language || ''])
      .map((l) => String(l).slice(0, 2).toLowerCase())
      .find((l) => LANGS.includes(l));
    const target = LANGS.includes(stored) ? stored : detected;
    if (target) location.replace(`${target}/index.html`);
  }

  // 3. Mobile navigation ---------------------------------------------------------------------
  const header = $('.site-header');
  const menuButton = $('.menu-btn');
  const nav = $('#site-nav');
  if (header && menuButton && nav) {
    const setOpen = (open) => {
      header.classList.toggle('is-open', open);
      menuButton.setAttribute('aria-expanded', String(open));
      menuButton.setAttribute('aria-label', menuButton.dataset[open ? 'closeLabel' : 'openLabel']);
    };
    menuButton.addEventListener('click', () => setOpen(menuButton.getAttribute('aria-expanded') !== 'true'));
    doc.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') {
        setOpen(false);
        menuButton.focus();
      }
    });
    nav.addEventListener('click', (event) => {
      if (event.target.closest('a')) setOpen(false);
    });
    window.matchMedia('(min-width: 72rem)').addEventListener('change', (event) => {
      if (event.matches) setOpen(false);
    });
  }

  // 4. Reveal-on-scroll (only elements below the fold are hidden, so nothing flashes) -------
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduceMotion && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -6% 0px', threshold: 0.05 },
    );
    $$('[data-reveal]').forEach((el) => {
      if (el.getBoundingClientRect().top > window.innerHeight * 0.92) {
        el.classList.add('will-reveal');
        observer.observe(el);
      }
    });
  }

  // 5. Learning page: category filter --------------------------------------------------------
  const filters = $('[data-filters]');
  if (filters) {
    const buttons = $$('button[data-filter]', filters);
    const cards = $$('[data-category]');
    const status = $('[data-count]');
    const apply = (filter) => {
      let shown = 0;
      cards.forEach((card) => {
        const match = filter === 'all' || card.dataset.category === filter;
        card.hidden = !match;
        if (match) shown += 1;
      });
      buttons.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.filter === filter)));
      if (status) status.textContent = `${filters.dataset.showing} ${shown}`;
    };
    buttons.forEach((button) => button.addEventListener('click', () => apply(button.dataset.filter)));
    filters.hidden = false;
  }

  // 6. Contact: reveal e-mail on demand, validate the form, build a mailto: draft ------------
  const decode = (value) => {
    try {
      return atob(value);
    } catch {
      return '';
    }
  };

  const copyButton = (address, labels) => {
    const button = doc.createElement('button');
    button.type = 'button';
    button.className = 'btn btn-ghost btn-sm';
    button.textContent = labels.copy;
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(address);
        button.textContent = labels.copied;
        setTimeout(() => (button.textContent = labels.copy), 2000);
      } catch {
        const range = doc.createRange();
        range.selectNodeContents(button.previousSibling);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
      }
    });
    return button;
  };

  const reveal = $('[data-reveal-email]');
  if (reveal) {
    reveal.addEventListener('click', () => {
      const address = decode(reveal.dataset.e);
      const out = $('[data-email-out]');
      if (!address || !out) return;
      const link = doc.createElement('a');
      link.href = `mailto:${address}`;
      link.textContent = address;
      out.replaceChildren(link, copyButton(address, reveal.dataset));
      out.hidden = false;
      reveal.hidden = true;
      link.focus();
    });
  }

  const form = $('[data-contact-form]');
  if (form) {
    form.hidden = false;
    const limits = { name: [1, 80], email: [3, 120], subject: [0, 100], message: [10, 1000] };
    const text = (key, params = {}) =>
      (form.dataset[key] || '').replace(/\{(\w+)\}/g, (match, name) => (name in params ? params[name] : match));
    const field = (name) => form.elements[name];
    const errorBox = (name) => $(`#cf-${name}-err`, form);
    const clean = (value) => String(value).replace(/[\r\n]+/g, ' ').trim();

    const problem = (name) => {
      const el = field(name);
      if (name === 'consent') return el.checked ? '' : text('msgConsent');
      const value = name === 'message' ? el.value.trim() : clean(el.value);
      const [min, max] = limits[name];
      if (min > 0 && !value) return text('msgRequired');
      if (value && name === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) return text('msgEmail');
      if (value && value.length < min) return text('msgMin', { min });
      if (value.length > max) return text('msgMax', { max });
      return '';
    };

    const show = (name, message) => {
      const el = field(name);
      const box = errorBox(name);
      box.textContent = message;
      box.hidden = !message;
      if (message) el.setAttribute('aria-invalid', 'true');
      else el.removeAttribute('aria-invalid');
    };

    ['name', 'email', 'subject', 'message', 'consent'].forEach((name) => {
      field(name).addEventListener('blur', () => show(name, problem(name)));
      field(name).addEventListener('input', () => {
        if (field(name).getAttribute('aria-invalid') === 'true') show(name, problem(name));
      });
    });

    const status = $('[data-status]', form);
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const names = ['name', 'email', 'subject', 'message', 'consent'];
      const failed = names.filter((name) => {
        const message = problem(name);
        show(name, message);
        return message;
      });
      status.className = 'form-status';
      if (failed.length) {
        status.textContent = text('msgSummary');
        status.classList.add('is-error');
        field(failed[0]).focus();
        return;
      }
      const address = decode(form.dataset.e);
      const subject = clean(field('subject').value) || text('subjectDefault');
      const body = `${field('message').value.trim()}\n\n— ${clean(field('name').value)} <${clean(field('email').value)}>`;
      const url = `mailto:${address}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      status.textContent = text('msgSuccess');
      status.classList.add('is-ok');
      form.dispatchEvent(new CustomEvent('draft', { detail: { url } })); // lets tests observe the result
      if (!form.hasAttribute('data-dry-run')) location.href = url;
    });
  }
})();
