# Personal website of Nurzhan Amambay (Kazakh / Russian / English)

Original, accessible and responsive personal website made for **TSIS #01 - Software Engineering, KBTU**
("Vibe-Coded Personal Website"). It was written with an AI coding assistant
(**Claude Code, model Claude Sonnet 5.5**) under the student's direction; the process is documented in the report and in the AI evidence.

* **Live site:** <https://nurzhanamambay.site.je> (InfinityFree free hosting, HTTPS; uploaded on 2026-12-07). Source: <https://github.com/uudx/personal-site>.
* **Languages:** Kazakh (default), Russian, English. Separate pre-rendered pages: `/kk/`, `/ru/`, `/en/`; the root page is a language chooser.
* **Pages:** Home, Education, Learning, Beyond studies, Projects, Plans, Contact; a language-aware 404 page.
* **No frameworks, no build-time packages, no tracking, no cookies, no remote fonts or scripts.** Node.js 20+ is the only requirement.

## Quick start

```powershell
node build.mjs            # development build into dist/ (TODO placeholders are allowed)
node tools/serve.mjs      # preview at http://localhost:4173/
node --test tests/        # automated tests (27 test cases)
```

The same through npm: `npm run build`, `npm run serve`, `npm test`, `npm run check` (build + tests).

## Before publishing

1. The personal facts were filled in on 2026-12-07 from the owner's own message (no `TODO:` is left). Any later change goes into `src/content/kk.json`, `ru.json`, `en.json`, which must keep the same structure. The Kazakh and Russian text still has to be proofread by the owner.
2. The public contact mailbox and the GitHub profile link are in `site.config.json` (`contact`).
3. The public HTTPS address (InfinityFree free subdomain) is in `siteUrl` (`https://nurzhanamambay.site.je`). Without it the release build refuses to finish.
4. Run `node build.mjs --release`. The **release build refuses to finish** while a placeholder is left, a link is not `https://`, the contact is missing or the photo file does not exist.
5. Upload the **contents** of `dist/` (not the folder itself) to the `htdocs` folder of the hosting account: with FileZilla, or with `powershell -ExecutionPolicy Bypass -File tools/upload-infinityfree.ps1 -User if0_XXXXXXXX` (asks for the FTP password at a hidden prompt; see `docs/08-deployment-launch.md`).

## Project layout

```
build.mjs                  static generator (content JSON + templates -> dist/), checks, release gate
site.config.json           languages, page list, contact, photo, public URL
src/content/{kk,ru,en}.json  all visible text (one file per language, identical structure)
src/templates/             html.mjs (escaping tagged template), layout.mjs, pages.mjs, icons.mjs
src/assets/                css/styles.css, js/main.js (progressive enhancement), img/
src/static/.htaccess       headers and error page for Apache (InfinityFree)
tools/                     serve.mjs, screenshots.mjs, browser-check.mjs, check-deployed.mjs, build-docs.mjs, make-diagrams.mjs, upload-infinityfree.ps1
tests/                     node:test suites (T-01 .. T-23)
docs/                      report chapters, diagram sources (.mmd/.svg), evidence, AI log
AGENTS.md                  rules for AI coding assistants working on this repository
```

## Design in one paragraph

Each page exists as plain HTML for each language, so the site works without JavaScript and every page has the right `lang` attribute.
A small script adds the mobile menu, the category filter on the Learning page, remembering the chosen language, and a validated
"contact" form that only prepares an e-mail draft in the visitor's own mail program (no server, no data stored).
The e-mail address is not written in the HTML as text; it is assembled on click. A Content-Security-Policy (meta tag and `.htaccess`)
allows exactly one inline script by its SHA-256 hash. Colours have light and dark tokens (`prefers-color-scheme`), motion respects `prefers-reduced-motion`,
and there is a print stylesheet.

## Quality checks

| Check | Command | Needs |
|---|---|---|
| Automated tests (structure, i18n parity, accessibility rules, security headers, privacy, size budget, release gate, server safety) | `node --test tests/` | Node 20 |
| Real-browser check in Edge or Chrome: 105 page/width/language combinations, menu, language switching, skip link, form, colour schemes, console clean | `node tools/browser-check.mjs http://localhost:4173` | a local Edge/Chrome (`BROWSER_PATH` can point to another) |
| Evidence screenshots | `node tools/screenshots.mjs http://localhost:4173 docs/evidence/dev` | same |
| Check of the deployed site (HTTPS and certificate, 21 pages, headers, links, 404, byte-for-byte comparison with `dist/`) | `node tools/check-deployed.mjs https://your-address --browser --compare dist --out docs/evidence/launch/deployed-check.md` (`--browser` because InfinityFree challenges plain HTTP clients) | internet and a local Edge/Chrome |
| Submission documents | `node tools/build-docs.mjs` | same browser; writes `submission/` |

## Known limitations

Listed in `docs/known-limitations.txt` and in chapter 6 of the report (no Firefox/Safari run, no screen-reader walkthrough recorded yet, Kazakh and Russian text must be proofread by the owner, free hosting limits).

## Licence and credits

Code: MIT (see `LICENSE`). Text and photograph: all rights reserved by the site owner. Created by Nurzhan Amambay with Claude Code.
No code, text, layout or palette was copied from another student's site.
