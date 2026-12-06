# AGENTS.md - instructions for AI coding assistants

This repository is a student's personal website (TSIS #01, KBTU). The human owner is responsible for every line. Keep the project
**small, readable and explainable by a student**.

## Hard rules

1. **Never invent personal facts.** Every statement about the owner (school, major, hobbies, projects, achievements, plans, contact) comes from the owner. Unknown facts stay as visible `TODO:` placeholders; `node build.mjs --release` must keep failing while any remain.
2. **Never copy** text, code, layout or palette from another student's site or from a template. The assignment fails identical sites.
3. **No secrets** in the repository: no passwords, tokens, FTP data, e-mail passwords. Hosting credentials belong to the owner and stay outside git.
4. **No third-party runtime code**: no CDN scripts, no remote fonts, no analytics, no cookies. Do not load libraries into the page "just to test".
5. **No dependencies** unless the owner asks. Node 20 built-ins only (`node:test`, `node:fs`, ...).
6. **Do not publish or push** anything unless the owner has asked for it in the current session (on 2026-12-07 the owner asked for the source code to be published on GitHub); the owner decides what leaves the machine. The website itself is hosted on InfinityFree (assignment rule); do not buy hosting or a domain.

## Architecture (do not break)

* `build.mjs` renders `dist/` from `src/content/<lang>.json` + `src/templates/*.mjs`. Every language file has the **same structure** (`checkParity`).
* All dynamic text goes through the escaping `html` tagged template in `src/templates/html.mjs`. Use `raw()` only for trusted constants (the one inline script, icon SVG).
* The single inline script is whitelisted in the Content-Security-Policy by SHA-256. If you change that snippet, the hash changes automatically; keep it the only inline script (test T-10).
* `src/assets/js/main.js` is progressive enhancement: the site must remain fully usable with JavaScript disabled.
* Accessibility is a requirement, not polish: one `h1` per page, skip link, visible focus, labels for every control, `lang` on every page, contrast >= 4.5:1 (3:1 for large text), target size >= 24 px, `prefers-reduced-motion` respected.
* The root `/` page is a language chooser; the language folders are static: `/kk/`, `/ru/`, `/en/`.

## Commands

```
node build.mjs                # dev build -> dist/
node build.mjs --release      # release gate (no TODO, https links, contact present, photo exists)
node tools/serve.mjs          # preview on http://localhost:4173/
node --test tests/            # all tests must pass before a commit
node tools/browser-check.mjs http://localhost:4173     # real browser (Edge/Chrome via DevTools protocol)
node tools/build-docs.mjs     # submission/ PDFs (needs a clean git tree for a clean report)
powershell -ExecutionPolicy Bypass -File tools/upload-infinityfree.ps1 -User if0_XXXXXXXX   # FTP upload of dist/; the OWNER types the password at the prompt
node tools/check-deployed.mjs https://nurzhanamambay.site.je --browser --compare dist       # live-site check; --browser because InfinityFree challenges plain HTTP clients
```

## Workflow expected from an assistant

1. Read the failing test or the requirement first (`docs/01-requirements.md`, acceptance criteria AC-01..AC-25).
2. Change the smallest thing that works; add or update a test (IDs `T-nn`) when behaviour changes.
3. Run `node --test tests/` and, for visible changes, look at the page in a real browser (desktop and 375 px, light and dark).
4. Commit small, with a message that says why (`feat:`, `fix:`, `test:`, `docs:`, `chore:`), ending with the co-author line of the tool.
5. If something could not be verified, say so in the commit or in `docs/known-limitations.txt`; never mark a test PASS that was not run.

## Platform pitfalls already met in this project (Windows)

* Windows PowerShell 5.1: `Set-Content -Encoding utf8` writes a **byte-order mark** and breaks JSON (incident E-05). Write files with the editor tool, or use .NET `WriteAllText` with `UTF8Encoding($false)`.
* PowerShell 5.1 turns stderr of native commands into fake errors (git line-ending warnings give a non-zero exit although the command worked). Check the real result instead of the exit code.
* Line endings are normalised by `.gitattributes` (`eol=lf`).
* The local branch is `feat/personal-site`, the GitHub default branch is `main`. A bare `git push` refuses (different names), so push with `git push origin feat/personal-site:main`. The first push of 2026-12-07 was rejected once by the credential manager and accepted on the second try (incident E-10); if it keeps failing, the owner runs the push in their own terminal. Never paste a token into the chat or into a file.
* InfinityFree answers plain HTTP clients (curl, Node `fetch`) with its own "browser check" page instead of the site, and `curl` without a User-Agent can even fail with a TLS "server closed abruptly" error. That is the host's anti-bot layer, not a broken site: check the live site from inside a real browser (`--browser`). Never write code that solves or forges that check.
* The host re-encodes uploaded JPEG files (DEF-14: `portrait.jpg` grows from 30,574 to 42,636 bytes), so a byte comparison of images can differ although the upload was exact; code and text must still be byte-identical.
* The release build upgrades `http:` to `https:` with a script on every page, so a **release** build previewed on `http://localhost` bounces to `https://localhost`. Preview a dev build (`node build.mjs`), and keep the release build for the upload.
* Escape sequences like `﻿` typed through some editors are silently turned into the literal character; use `\p{Cf}` or a named constant.

## Style

Plain JavaScript (ES modules), 2 spaces, single quotes, short functions, comments that say **why**. Text in the interface is
short, friendly and the same in meaning in all three languages. Kazakh and Russian text must be proofread by the owner.
