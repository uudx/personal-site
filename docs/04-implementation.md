# 4. Vibe-coded implementation (Task 4)

## 4.1 Workflow

The site was generated with an AI coding assistant, **Claude Code (Anthropic) running Claude Sonnet 5.5**, inside the Claude desktop app, which also provides a built-in browser pane that was used to look at and test the result. The exact initial prompt and the first usable output are preserved in `03_AI_Evidence.pdf` (exchanges E-01 and E-02). The sequence was: assignment brief and example read, requirements and architecture decided, generator and content model written, styles and script written, tests written, defects found in the browser and fixed, agentic review and corrections, documentation. Every step is a commit.

The student's role in this session: supplied the assignment, a scope example, the name, a portrait photograph and (on 2026-12-07) the personal facts, and must still proofread Kazakh and Russian, deploy, test with another person and attend the checkpoints. The student remains responsible for every claim and line of code and must be able to explain them (see `docs/demo-guide.md` for a walkthrough).

## 4.2 Repository layout

```
personal-site/
  README.md, AGENTS.md, LICENSE, package.json, .gitignore, .gitattributes
  site.config.json          languages, pages, contact settings, optional photo
  build.mjs                 generator + parity check + release gate
  src/
    content/kk.json ru.json en.json      ALL texts (identical structure)
    templates/layout.mjs pages.mjs html.mjs icons.mjs
    assets/css/styles.css  assets/js/main.js  assets/img/portrait.jpg favicon.svg
    static/.htaccess                      copied to the site root
  tests/                    node:test suites (site, preview server, markdown)
  tools/                    serve, screenshots, browser-check, check-deployed,
                            make-diagrams, build-docs (+ lib/)
  docs/                     this report's Markdown, diagrams (.mmd + .svg), evidence
  dist/  submission/        generated, not committed
```

## 4.3 Commands and conventions

| Command | Purpose |
|---|---|
| `npm run build` | development build into `dist/` (placeholders allowed) |
| `npm run build:release` | release build: refuses placeholders, missing contact, non-https addresses and links |
| `npm run serve` | preview at http://localhost:4173 |
| `npm test` | all automated tests (Node 20, no installation needed) |
| `node tools/browser-check.mjs <url>` | real-browser checks in Edge or Chrome |
| `node tools/check-deployed.mjs <https-url> --browser --compare dist` | checks of the published site from inside a real browser (the host challenges plain HTTP clients), TLS certificate, and a byte-for-byte comparison with `dist/` |
| `node tools/screenshots.mjs <url> <dir>` | evidence screenshots |
| `node tools/make-diagrams.mjs` | regenerate diagrams and wireframes |
| `node tools/build-docs.mjs` | rebuild the submission package |

Conventions: ES modules, no dependencies, two-space indentation, every user-visible string lives in the content files, every interpolated value goes through the escaping `html` tag, no inline styles or handlers (the policy forbids them), design tokens in `:root`, commit messages in the form `type(scope): summary` with a body explaining why.

## 4.4 Inspection and clean-up of generated code

| Check | Result |
|---|---|
| Dependencies | none: `package.json` has no `dependencies` or `devDependencies`; no `node_modules` |
| Unused code | an icon-usage review found two unused icons (`copy`, `check`) which were removed; a scan of all 109 CSS class names against templates, script and built pages found none unused |
| Placeholder text | none left in the content files since the student supplied the facts (E-09); the release build still refuses any `TODO:` and, until the public address is known, an empty `siteUrl` |
| Fabricated claims | none: no personal fact was generated (chapter 2) |
| Exposed secrets | none: `git grep` over all tracked files (private keys, cloud and VCS tokens, `password=`/`token=` assignments, URLs with credentials) found 0 hits twice on 2026-12-07: over 85 files just before the repository was published, and over 109 files (`git grep --cached`) just before the final commit that holds the launch evidence. A search of the whole commit history for the hosting account number found nothing, and the FTP password was typed by the owner at a hidden prompt, so it never reached a file or a command line; `.gitignore` excludes `.env*`, keys and build output |
| Unnecessary packages | none, because there are no packages |
| Third-party requests | none (test `T-10`) |
| Image | portrait re-encoded to 480 x 600, 30 KB, all metadata removed (`T-11`) |

## 4.5 Commit history

{{gitlog}}

## 4.6 Size of the result

33 files, 258 KB in `dist/`. Per page, HTML is about 8-14 KB (3 KB gzip), the stylesheet 23.6 KB (5.6 KB gzip), the script 8.9 KB (3.1 KB gzip), the portrait 30.6 KB. First load of the home page is about 41 KB over the wire, far below the 100 KB budget of `NFR-06`. The source (generator, templates, CSS, JavaScript, tests, tools) is about 4,300 lines in 18 files.
