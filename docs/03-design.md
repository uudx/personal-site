# 3. Software design and UML (Task 3)

## 3.1 Sitemap

The root `index.html` is a language chooser; each language folder holds the same seven pages with identical file names, so a page in one language maps to the same file name in another. `404.html` is shared and multilingual. The privacy statement and the accessibility note are sections of the contact page, linked from every footer.

![Sitemap: language chooser, three language folders with identical pages, 404](diagrams/sitemap.svg)

Mermaid source (`docs/diagrams/sitemap.mmd`):

{{include:diagrams/sitemap.mmd}}

## 3.2 Low-fidelity wireframes

The desktop wireframe shows the home page with the single-row header (brand, seven links, language switch), the hero with introduction and portrait, and the card grids. The mobile wireframe shows the collapsed header (brand mark, language switch, menu button) and the opened menu. Below 72 rem the navigation collapses behind the menu button; without JavaScript the links simply stay visible.

![Desktop wireframe (1280 px)](diagrams/wireframe-desktop.svg)

![Mobile wireframe (375 px), menu closed and open](diagrams/wireframe-mobile.svg)

## 3.3 Architecture

The site is a **static site generated at build time**. There is no server-side code and no database.

* **Content** is separated from presentation: `src/content/{kk,ru,en}.json` hold every text; `site.config.json` holds the list of languages and pages, the contact settings and the optional photo.
* **Templates** are JavaScript functions: `layout.mjs` (document shell, header, navigation, language switch, footer, chooser, 404), `pages.mjs` (one function per page), `html.mjs` (tagged template that escapes every interpolated value), `icons.mjs`.
* **`build.mjs`** loads the content, checks that the three files have identical structure, refuses unsafe content in release mode, renders `3 languages x 7 pages = 21` pages plus the chooser and 404, copies assets and writes `.htaccess`, `robots.txt` and (when the public address is known) `sitemap.xml` into `dist/`.
* **Assets**: one stylesheet, one script, one image, one favicon. No framework, no web fonts, no third-party request.
* **Hosting**: `dist/` is uploaded unchanged to InfinityFree. Only static files are served.
* **Tests** (`node --test`) build the site into a temporary folder and verify it; **tools** capture screenshots, run browser checks and check a deployed address.

![Component diagram: build time, static hosting and browser run time](diagrams/components.svg)

{{include:diagrams/components.mmd}}

## 3.4 Page and component structure

Every page is `skip link` + `header` (brand, language switch, menu button, main navigation) + `main` + `footer` (name, note, privacy and accessibility links, update date, licence). `main` differs per page:

| Page (file) | Main components |
|---|---|
| Home (`index.html`) | hero (eyebrow, `h1` with highlighted name, headline, introduction, two calls to action, second language selector, portrait), "at a glance" definition list, six navigation cards |
| Education (`education.html`) | timeline of institutions with programme, place, summary, highlights |
| Learning (`learning.html`) | category filter (shown only with JavaScript), subject cards with term, description, skills |
| Beyond class (`beyond.html`) | hobby cards, achievements list, activity cards |
| Projects (`projects.html`) | project cards with status, tags, safe links or a "no public link" note |
| Plans (`plans.html`) | roadmap cards by horizon, skills to develop |
| Contact (`contact.html`) | form, e-mail reveal button, optional profile links, privacy statement, accessibility note |

## 3.5 Navigation and language switching

* **Navigation**: the same seven links in the same order on every page; the current page has `aria-current="page"`. The footer links to the privacy and accessibility sections.
* **Language switching** is a plain link from `/<lang>/<page>.html` to `/<other>/<page>.html`; no JavaScript is needed, and the page id is preserved. Each page declares `<html lang>`, and the switch links carry `lang` and `hreflang`, so assistive technology reads each label in its own language.
* **First visit**: the root chooser works without JavaScript. With JavaScript, it redirects to the language stored from an earlier click or, failing that, to the first supported language of the browser (`navigator.languages`).
* **Storage approach**: the only stored datum is `lang` in the visitor's own `localStorage`, written only after an explicit click on a language link, guarded by `try/catch` for browsers that block storage. No cookies and no server-side storage exist.

![Sequence: first visit, automatic language choice and manual switch](diagrams/sequence-language.svg)

{{include:diagrams/sequence-language.mmd}}

![Sequence: contact form builds a mail draft locally](diagrams/sequence-contact.svg)

{{include:diagrams/sequence-contact.mmd}}

## 3.6 Design decisions and trade-offs

**DD-01 Static pages pre-rendered per language, instead of a single-page application with client-side translation or a PHP site.**

* *For*: works without JavaScript; every language has crawlable, bookmarkable URLs with correct `<html lang>`; fastest possible load; nothing to break on a free host; trivially secure (no server code).
* *Against*: three copies of each page (generated, so no manual duplication); changing the content requires a rebuild and a new upload; no server-side features such as a database-backed form.
* *Decision*: static generation, because the content is small and rarely changes and the brief values correctness of language declaration and accessibility.

**DD-02 No CSS framework and no npm dependencies, instead of Bootstrap or Tailwind (which the assignment allows).**

* *For*: about 24 KB of CSS (5.6 KB gzip) and 9 KB of JavaScript; no supply-chain risk; no unused code to clean up; a strict Content-Security-Policy with no third-party origins; the author can explain every line.
* *Against*: more CSS to write and maintain; fewer ready-made widgets; consistent design depends on discipline (design tokens in `:root`).
* *Decision*: hand-written CSS with design tokens, light and dark schemes and a `prefers-reduced-motion` guard.

**DD-03 Contact by e-mail draft (`mailto:`), instead of a PHP or third-party form service.**

* *For*: nothing is stored or transmitted by the site, so there is no spam target, no database and no data-protection duty; works on any static host; no third-party script.
* *Against*: no delivery guarantee (needs a configured mail application); no server-side validation, which is acceptable because the page never receives the data.
* *Decision*: `mailto:` with client-side validation for politeness.

**DD-04 Content-Security-Policy in a `<meta>` tag plus HTTP headers, with one hashed inline script.**

* *For*: protection does not depend on the host's configuration; the single inline statement that adds the `js` class before first paint is allowed by its SHA-256 hash, so `unsafe-inline` is never needed.
* *Against*: `frame-ancestors` cannot be set by `<meta>` (it is in `.htaccess` only); if the snippet changes the hash changes (the build computes it, test `T-10` checks it).

**DD-05 E-mail obfuscation by base64 plus click-to-reveal.** It keeps the address out of the HTML and away from simple harvesters, at the cost of one extra click and a requirement for JavaScript; the form and optional profile links remain available as alternatives.

## 3.7 Reuse and licensing

| Reused component | Origin | Licence |
|---|---|---|
| Node.js built-ins (`node:test`, `node:fs`, `node:http`, `node:crypto`, `node:zlib`) | Node.js 20 runtime | MIT (runtime, not redistributed) |
| Everything else (generator, templates, CSS, JavaScript, icons, favicon, tools, tests, diagrams) | written for this project | MIT, see `LICENSE` |
| Portrait and personal text | the student | all rights reserved by the student |
| Fonts | operating-system fonts | not redistributed |

No npm package, CDN file, font, template or icon set is used. **Originality note**: the visual identity (warm paper palette with a teal accent, arch-shaped portrait), the structure and the code were created from scratch for this assignment. A classmate's published example site was opened once only to understand which sections are expected (scope calibration); no text, markup, style or asset was taken from it, and the assignment's three reference sites were used as inspiration only.
