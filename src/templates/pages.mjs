// One render function per page id. Each returns the <main> inner HTML for a language.
import { html, raw, esc, fill } from './html.mjs';
import { icon } from './icons.mjs';
import { pageFile, initialsOf } from './layout.mjs';

const items = (list, fn) => (list || []).map(fn);

/** Standard page header: icon chip, <h1> and lead paragraph. */
const pageHead = (ctx, id) => {
  const p = ctx.t.pages[id];
  return html`<header class="page-head container">
  <span class="page-icon" aria-hidden="true">${icon(id)}</span>
  <div>
    <h1>${p.h1}</h1>
    <p class="lead">${p.lead}</p>
  </div>
</header>`;
};

/** Portrait: the owner's photo when configured, otherwise a generated monogram. */
const portrait = (ctx) => {
  const { cfg, t } = ctx;
  if (cfg.photo) {
    return html`<img src="../assets/img/${cfg.photo.file}" alt="${t.profile.photoAlt}" width="${cfg.photo.width}" height="${cfg.photo.height}" decoding="async" fetchpriority="high">`;
  }
  return raw(`<svg class="monogram" viewBox="0 0 400 500" aria-hidden="true" focusable="false">
    <path class="m-arch-1" d="M30 500V200a170 170 0 0 1 340 0V500z"/>
    <path class="m-arch-2" d="M90 500V210a110 110 0 0 1 220 0V500z"/>
    <circle class="m-sun" cx="312" cy="96" r="30"/>
    <text class="m-text" x="200" y="330" text-anchor="middle">${esc(initialsOf(ctx.t.profile.name))}</text>
  </svg>`);
};

const linkLabel = (label, lang) => (typeof label === 'string' ? label : label[lang] || Object.values(label)[0]);

export const pages = {
  home(ctx) {
    const { t, cfg, lang } = ctx;
    const p = t.pages.home;
    const pr = t.profile;
    const [before, after] = p.h1.split('{name}');
    const glance = [
      ['university', pr.glance.university],
      ['major', pr.glance.major],
      ['year', pr.glance.year],
      ['school', pr.glance.school],
    ];
    return html`<section class="hero container" aria-labelledby="hero-title">
  <div class="hero-copy">
    <p class="eyebrow">${p.eyebrow}</p>
    <h1 id="hero-title" class="hero-title">${before}<span class="mark">${pr.name}</span>${after}</h1>
    <p class="hero-headline">${pr.headline}</p>
    <p class="hero-intro">${pr.intro}</p>
    <div class="actions">
      <a class="btn btn-primary" href="education.html">${p.ctaPrimary}${icon('arrow')}</a>
      <a class="btn btn-ghost" href="contact.html">${p.ctaSecondary}</a>
    </div>
    <div class="read-in" role="group" aria-labelledby="read-in-label">
      <span id="read-in-label" class="read-in-label">${icon('globe')}${p.readIn}</span>
      ${cfg.languages.map(
        (l) => html`<a class="pill-link" href="../${l.code}/index.html" lang="${l.code}" hreflang="${l.code}"${l.code === lang ? html` aria-current="true"` : ''}>${l.label}</a>`,
      )}
    </div>
  </div>
  <div class="hero-figure">
    <div class="arch"><div class="arch-inner${cfg.photo ? ' has-photo' : ''}">${portrait(ctx)}</div><span class="orb" aria-hidden="true"></span></div>
  </div>
</section>

<section class="container section" aria-labelledby="glance-title">
  <h2 id="glance-title" class="section-title">${p.glanceTitle}</h2>
  <dl class="glance">
    ${glance.map(([key, value]) => html`<div class="glance-item" data-reveal><dt>${p.glanceLabels[key]}</dt><dd>${value}</dd></div>`)}
  </dl>
</section>

<section class="container section" aria-labelledby="explore-title">
  <h2 id="explore-title" class="section-title">${p.exploreTitle}</h2>
  <ul class="card-grid">
    ${cfg.pages
      .filter((pid) => pid !== 'home')
      .map(
        (pid) => html`<li data-reveal><a class="nav-card" href="${pageFile(pid)}">
      <span class="nav-card-icon" aria-hidden="true">${icon(pid)}</span>
      <span class="nav-card-title">${t.nav[pid]}</span>
      <span class="nav-card-text">${p.cards[pid]}</span>
      <span class="nav-card-go" aria-hidden="true">${icon('arrow')}</span>
    </a></li>`,
      )}
  </ul>
</section>`;
  },

  education(ctx) {
    const { t } = ctx;
    const p = t.pages.education;
    return html`${pageHead(ctx, 'education')}
<section class="container section" aria-label="${p.title}">
  <ol class="timeline">
    ${items(
      t.education.items,
      (it) => html`<li class="timeline-item" data-reveal>
      <p class="timeline-period"><span class="visually-hidden">${p.labels.period}: </span>${it.period}</p>
      <article class="card">
        <h2 class="h3">${it.institution}</h2>
        <dl class="facts">
          <div><dt>${p.labels.programme}</dt><dd>${it.programme}</dd></div>
          <div><dt>${p.labels.place}</dt><dd>${it.place}</dd></div>
        </dl>
        <p>${it.summary}</p>
        <h3 class="h4">${p.labels.highlights}</h3>
        <ul class="bullets">${items(it.highlights, (h) => html`<li>${h}</li>`)}</ul>
      </article>
    </li>`,
    )}
  </ol>
</section>`;
  },

  learning(ctx) {
    const { t } = ctx;
    const p = t.pages.learning;
    const L = t.learning;
    const used = new Set(L.subjects.map((s) => s.category));
    const cats = L.categories.filter((c) => used.has(c.id));
    const label = (id) => (L.categories.find((c) => c.id === id) || { label: id }).label;
    return html`${pageHead(ctx, 'learning')}
<section class="container section" aria-label="${p.title}">
  <div class="filters" role="group" aria-label="${p.filterLabel}" data-filters data-showing="${p.showing}" hidden>
    <button class="chip chip-btn" type="button" data-filter="all" aria-pressed="true">${p.filterAll}</button>
    ${cats.map((c) => html`<button class="chip chip-btn" type="button" data-filter="${c.id}" aria-pressed="false">${c.label}</button>`)}
  </div>
  <p class="visually-hidden" role="status" aria-live="polite" data-count></p>
  <ul class="card-grid subjects">
    ${items(
      L.subjects,
      (s) => html`<li class="card subject" data-reveal data-category="${s.category}">
      <p class="meta"><span class="chip">${label(s.category)}</span><span>${p.termLabel}: ${s.term}</span></p>
      <h2 class="h3">${s.title}</h2>
      <p>${s.description}</p>
      <p class="tags-label">${p.skillsLabel}</p>
      <ul class="tags">${items(s.skills, (k) => html`<li>${k}</li>`)}</ul>
    </li>`,
    )}
  </ul>
</section>`;
  },

  beyond(ctx) {
    const { t } = ctx;
    const p = t.pages.beyond;
    const B = t.beyond;
    return html`${pageHead(ctx, 'beyond')}
<section class="container section" aria-labelledby="hobbies-title">
  <h2 id="hobbies-title" class="section-title">${p.hobbiesTitle}</h2>
  <ul class="card-grid">
    ${items(B.hobbies, (h) => html`<li class="card" data-reveal><h3 class="h4">${h.title}</h3><p>${h.text}</p></li>`)}
  </ul>
</section>
<section class="container section" aria-labelledby="ach-title">
  <h2 id="ach-title" class="section-title">${p.achievementsTitle}</h2>
  <ol class="achievements">
    ${items(
      B.achievements,
      (a) => html`<li class="achievement" data-reveal><span class="year-badge">${a.when}</span><div><h3 class="h4">${a.title}</h3><p>${a.text}</p></div></li>`,
    )}
  </ol>
</section>
<section class="container section" aria-labelledby="act-title">
  <h2 id="act-title" class="section-title">${p.activitiesTitle}</h2>
  <ul class="card-grid">
    ${items(
      B.activities,
      (a) => html`<li class="card" data-reveal><p class="meta">${a.when}</p><h3 class="h4">${a.role} · ${a.org}</h3><p>${a.text}</p></li>`,
    )}
  </ul>
</section>`;
  },

  projects(ctx) {
    const { t, lang } = ctx;
    const p = t.pages.projects;
    const P = t.projects;
    return html`${pageHead(ctx, 'projects')}
<section class="container section" aria-label="${p.title}">
  <ul class="card-grid projects">
    ${items(
      P.items,
      (it) => html`<li class="card project" data-reveal>
      <p class="meta"><span class="chip chip-status">${P.statuses[it.status] || it.status}</span></p>
      <h2 class="h3">${it.title}</h2>
      <p>${it.summary}</p>
      <ul class="tags">${items(it.tags, (k) => html`<li>${k}</li>`)}</ul>
      ${it.links && it.links.length
        ? html`<ul class="link-list">${it.links.map(
            (l) => html`<li><a class="link-arrow" href="${l.url}" target="_blank" rel="noopener noreferrer">${linkLabel(l.label, lang)}${icon('external')}<span class="visually-hidden"> (${t.ui.external})</span></a></li>`,
          )}</ul>`
        : html`<p class="muted small">${p.noLink}</p>`}
    </li>`,
    )}
  </ul>
</section>`;
  },

  plans(ctx) {
    const { t } = ctx;
    const p = t.pages.plans;
    const P = t.plans;
    return html`${pageHead(ctx, 'plans')}
<section class="container section" aria-label="${p.title}">
  <ol class="roadmap">
    ${items(
      P.items,
      (it) => html`<li class="card roadmap-step" data-reveal>
      <p class="meta"><span class="chip">${P.horizons[it.horizon]}</span></p>
      <h2 class="h3">${it.title}</h2>
      <p>${it.text}</p>
    </li>`,
    )}
  </ol>
</section>
<section class="container section" aria-labelledby="skills-title">
  <h2 id="skills-title" class="section-title">${p.skillsTitle}</h2>
  <ul class="tags tags-lg">${items(P.skills, (s) => html`<li>${s}</li>`)}</ul>
</section>`;
  },

  contact(ctx) {
    const { t, cfg, lang } = ctx;
    const p = t.pages.contact;
    const F = t.form;
    const { emailUser, emailDomain, links } = cfg.contact;
    const encoded = emailUser && emailDomain ? Buffer.from(`${emailUser}@${emailDomain}`).toString('base64') : '';
    const field = (id, label, control, hint = '') => html`<div class="field">
        <label for="cf-${id}">${label}</label>
        ${control}
        <p class="field-error" id="cf-${id}-err" hidden></p>${hint}
      </div>`;
    return html`${pageHead(ctx, 'contact')}
<div class="container contact-layout">
  <section class="card contact-card" aria-labelledby="form-title">
    <h2 id="form-title" class="h3">${F.title}</h2>
    <noscript><p class="notice">${F.noscript}</p></noscript>
    ${encoded
      ? html`<form class="contact-form" novalidate hidden data-contact-form data-e="${encoded}"
      data-msg-required="${F.errors.required}" data-msg-email="${F.errors.email}" data-msg-min="${F.errors.min}" data-msg-max="${F.errors.max}"
      data-msg-consent="${F.errors.consent}" data-msg-summary="${F.errors.summary}" data-msg-success="${F.success}" data-subject-default="${F.subjectDefault}"
      data-copy="${F.copy}" data-copied="${F.copied}">
      ${field('name', F.name, html`<input id="cf-name" name="name" type="text" autocomplete="name" maxlength="80" required aria-describedby="cf-name-err">`)}
      ${field('email', F.email, html`<input id="cf-email" name="email" type="email" autocomplete="email" maxlength="120" required aria-describedby="cf-email-err">`)}
      ${field('subject', F.subject, html`<input id="cf-subject" name="subject" type="text" maxlength="100" aria-describedby="cf-subject-err">`)}
      ${field('message', F.message, html`<textarea id="cf-message" name="message" rows="6" maxlength="1000" required aria-describedby="cf-message-err"></textarea>`)}
      <div class="field field-check">
        <input id="cf-consent" name="consent" type="checkbox" required aria-describedby="cf-consent-err">
        <label for="cf-consent">${F.consent}</label>
        <p class="field-error" id="cf-consent-err" hidden></p>
      </div>
      <button class="btn btn-primary" type="submit">${F.submit}${icon('mail')}</button>
      <p class="form-status" role="status" aria-live="polite" data-status></p>
    </form>`
      : ''}
  </section>
  <aside class="contact-side" aria-labelledby="channels-title">
    <h2 id="channels-title" class="h3">${p.channelsTitle}</h2>
    <ul class="channel-list">
      ${encoded
        ? html`<li class="channel">
        <span class="channel-icon" aria-hidden="true">${icon('mail')}</span>
        <div>
          <p class="channel-label">${p.emailLabel}</p>
          <button class="btn btn-ghost btn-sm" type="button" data-reveal-email data-e="${encoded}" data-copy="${F.copy}" data-copied="${F.copied}">${p.emailReveal}</button>
          <p class="email-out" data-email-out hidden></p>
        </div>
      </li>`
        : ''}
      ${items(
        links,
        (l) => html`<li class="channel">
        <span class="channel-icon" aria-hidden="true">${icon('link')}</span>
        <div>
          <p class="channel-label">${linkLabel(l.label, lang)}</p>
          <a class="link-arrow" href="${l.url}" target="_blank" rel="noopener noreferrer">${l.display || l.url}${icon('external')}<span class="visually-hidden"> (${t.ui.external})</span></a>
        </div>
      </li>`,
      )}
    </ul>
    <p class="muted small">${p.note}</p>
  </aside>
</div>

<section id="privacy" class="container section prose" aria-labelledby="privacy-title" tabindex="-1">
  <h2 id="privacy-title" class="section-title">${t.privacy.title}</h2>
  <p class="lead">${t.privacy.intro}</p>
  <ul class="policy-list">
    ${items(t.privacy.items, (it) => html`<li><h3 class="h4">${it.title}</h3><p>${it.text}</p></li>`)}
  </ul>
</section>

<section id="accessibility" class="container section prose" aria-labelledby="a11y-title" tabindex="-1">
  <h2 id="a11y-title" class="section-title">${t.accessibility.title}</h2>
  <p>${t.accessibility.text}</p>
</section>`;
  },
};
