# 6. Testing, security and quality improvement (Task 6)

## 6.1 Strategy

Four layers, cheapest first. All results below are produced by running the checks, not typed in.

1. **Automated checks in Node** (`npm test`, `T-xx`): build the site into a temporary folder and verify structure, translations, links, accessibility markup, contrast of the design tokens, security policy, privacy, performance budget, release gate, preview server and the documentation converter. {{meta:testsPassed}} of {{meta:testsTotal}} tests passed in the run that produced this report.
2. **Real-browser checks** (`tools/browser-check.mjs`, `BC-xx`): headless Edge and Chrome driven through the DevTools protocol with real device emulation, real mouse clicks and real key presses.
3. **Manual checks** (`M-xx`): in-page contrast audit and the learning filter were done interactively; the usability test with another person and the screen-reader walkthrough are still to be done by the student.
4. **Deployed-site checks** (`D-xx`): `tools/check-deployed.mjs`, `tools/browser-check.mjs` and a real phone against the public URL. D-01 and D-02 were run on the live site on 2026-12-07 (chapter 8); D-03, the real phone, is still the student's task.

## 6.2 Requirements traceability: acceptance criterion to test to result

| AC | Requirement | Test(s) | Result |
|---|---|---|---|
| AC-01 | FR-08, FR-11 | T-17, T-04, T-23, BC-01 (Edge, Chrome) | {{all:T-17,T-04,T-23,BC-01@edge,BC-01@chrome}} |
| AC-02 | FR-08 | T-05, BC-03 (Edge, Chrome) | {{all:T-05,BC-03@edge,BC-03@chrome}} |
| AC-03 | FR-08 | T-17, T-05 | {{all:T-17,T-05}} |
| AC-04 | FR-09, NFR-02 | T-06 | {{all:T-06}} |
| AC-05 | FR-02..FR-07, NFR-08 | T-02, T-03 | {{all:T-02,T-03}} |
| AC-06 | FR-03 | M-03 | {{all:M-03}} |
| AC-07 | NFR-01 | BC-01 (Edge, Chrome), BC-06 (Edge, Chrome) | {{all:BC-01@edge,BC-01@chrome,BC-06@edge,BC-06@chrome}} |
| AC-08 | FR-09, NFR-01 | BC-02 (Edge, Chrome) | {{all:BC-02@edge,BC-02@chrome}} |
| AC-09 | NFR-01, NFR-03 | BC-01 (Edge, Chrome) | {{all:BC-01@edge,BC-01@chrome}} |
| AC-10 | NFR-02, NFR-03 | BC-04 (Edge, Chrome), T-08 | {{all:BC-04@edge,BC-04@chrome,T-08}} |
| AC-11 | NFR-03 | T-08 | {{all:T-08}} |
| AC-12 | NFR-03 | T-09, M-04 | {{all:T-09,M-04}} |
| AC-13 | FR-13 | T-13 | {{all:T-13}} |
| AC-14 | FR-10 | BC-05 (Edge, Chrome), T-14 | {{all:BC-05@edge,BC-05@chrome,T-14}} |
| AC-15 | FR-10 | BC-05 (Edge, Chrome), T-14 | {{all:BC-05@edge,BC-05@chrome,T-14}} |
| AC-16 | NFR-04 | T-11 | {{all:T-11}} |
| AC-17 | NFR-07 | T-16, T-19 | {{all:T-16,T-19}} |
| AC-18 | NFR-07, NFR-08 | T-03, T-19 | {{all:T-03,T-19}} |
| AC-19 | NFR-07 | T-01, T-18, T-22 (one per test file) | {{all:T-01,T-18,T-22}} |
| AC-20 | NFR-05 | T-10 | {{all:T-10}} |
| AC-21 | NFR-05 | T-15 | {{all:T-15}} |
| AC-22 | FR-12 | T-17, T-18, D-01 | {{all:T-17,T-18,D-01}} |
| AC-23 | NFR-05 | D-01, D-02, D-03 | {{all:D-01,D-02,D-03}} |
| AC-24 | NFR-06 | T-12 | {{all:T-12}} |
| AC-25 | usability | M-01 | {{all:M-01}} |

AC-23 is PENDING only because D-03 (the public address on a real phone) has not been done; AC-25 is pending because it needs a second person. Nothing is marked PASS without having been executed.

## 6.3 Executed tests by category (the assignment asks for at least 12)

| Category | Tests | Result |
|---|---|---|
| Navigation | T-06, BC-02 (Edge, Chrome) | {{all:T-06,BC-02@edge,BC-02@chrome}} |
| Three-language switching | T-05, T-17, BC-03 (Edge, Chrome) | {{all:T-05,T-17,BC-03@edge,BC-03@chrome}} |
| Responsive layouts | BC-01: 5 widths (320, 375, 768, 1024, 1280 px) x 3 languages x 7 pages = 105 pages, per browser | {{all:BC-01@edge,BC-01@chrome}} |
| Links and resources | T-07 (every internal link, asset and anchor of all built pages) | {{all:T-07}} |
| Forms | T-14, BC-05 (empty submit, localized errors, valid submit builds a `mailto:` draft, in all 3 languages) | {{all:T-14,BC-05@edge,BC-05@chrome}} |
| Accessibility | T-08, T-09, BC-04, M-04 | {{all:T-08,T-09,BC-04@edge,BC-04@chrome,M-04}} |
| Browser compatibility | BC-01..BC-06 in Microsoft Edge 158 and Google Chrome 158 (both Chromium; Firefox and Safari not available) | {{all:BC-06@edge,BC-06@chrome}} |
| Error handling | T-17 (404 page), T-18 (preview server: malformed URLs, traversal, redirects) | {{all:T-17,T-18}} |
| Security and privacy | T-10, T-11, T-15 | {{all:T-10,T-11,T-15}} |
| Performance | T-12 | {{all:T-12}} |
| Release safety | T-16, T-19 | {{all:T-16,T-19}} |
| Deployed site | D-01, D-02, D-03 | {{all:D-01,D-02,D-03}} |

### Real-browser results (assertions passed / total)

| Check | What it asserts | Edge (local) | Chrome (local) | Edge (live site) |
|---|---|---|---|---|
| BC-01 | no horizontal scroll (measured against the requested width), correct `lang`, script active, one `h1`, no broken image, no control below 24 x 24 px, no console error or CSP violation | {{result:BC-01@edge}} | {{result:BC-01@chrome}} | {{result:BC-01@launch}} |
| BC-02 | menu closed at start, real click opens it and changes the label, Escape closes it and returns focus | {{result:BC-02@edge}} | {{result:BC-02@chrome}} | {{result:BC-02@launch}} |
| BC-03 | real click on each language link from every page lands on the same page in the other language | {{result:BC-03@edge}} | {{result:BC-03@chrome}} | {{result:BC-03@launch}} |
| BC-04 | first Tab focuses the skip link, Enter moves focus into `main` | {{result:BC-04@edge}} | {{result:BC-04@chrome}} | {{result:BC-04@launch}} |
| BC-05 | empty submit shows 4 localized errors and a summary; valid submit produces a `mailto:` draft | {{result:BC-05@edge}} | {{result:BC-05@chrome}} | {{result:BC-05@launch}} |
| BC-06 | all pages in light and dark scheme load without console errors or CSP violations | {{result:BC-06@edge}} | {{result:BC-06@chrome}} | {{result:BC-06@launch}} |

Raw output: `docs/evidence/dev/browser-check-edge.md`, `browser-check-chrome.md` and, for the published site (https://nurzhanamambay.site.je, Edge only), `docs/evidence/launch/browser-check.md`. A negative control was run to prove that the overflow probe can fail (a 1500 px element was injected on purpose and detected); see defect DEF-08.

### All automated tests of this run

{{testtable}}

### Screenshots (real content supplied by the student)

{{screens:dev}}

## 6.4 Defects found and corrected

| ID | Defect | Found by | Root cause | Correction and re-test |
|---|---|---|---|---|
| DEF-01 | Browser blocked the only inline script (policy violation in the console) | opening the first build in the browser | the snippet contained quotes that the escaping template turned into `&#39;`, so its SHA-256 no longer matched the policy | inline snippet is emitted with `raw()`; `T-10` now requires the exact snippet; console clean in `BC-01`, `BC-06` |
| DEF-02 | Desktop navigation wrapped onto two rows at 1024 px | resizing the browser | seven Kazakh/Russian links need about 1090 px | breakpoint moved to 72 rem, link padding reduced; re-tested at 1024 and 1280 px (`BC-01`) |
| DEF-03 | Footer "last updated" showed the previous day | reading the footer after midnight local time | date taken from UTC | local calendar date used; footer shows 2026-12-07 on the screenshots |
| DEF-04 | Consent checkbox measured 22.4 px, below the 24 px minimum of WCAG 2.2 | in-page audit | default checkbox size | set to 1.6 rem (25.6 px); `BC-01` asserts the minimum for every control |
| DEF-05 | Mobile header wrapped onto two rows at 375 px | browser at 375 px | brand name, language switch and menu button did not fit | brand name hidden below 26 rem, menu button icon-only below 23 rem (still labelled); verified at 320 and 375 px |
| DEF-06 | Build failed with "Unexpected token" on `site.config.json` | running the build | a Windows shell command re-saved the file with a byte-order mark | JSON reader made BOM-tolerant (later made explicit, finding R-09) |
| DEF-07 | Four of the first 17 tests failed for test-code reasons | first test run | `<header>` inside `main` was counted as the site header; CSP regex ran on an escaped attribute; phone regex matched an ISO date and SVG path numbers; wrong field order assumed | tests corrected; suite green |
| DEF-08 | Browser-check overflow probe could not fail on emulated phones | negative control (inject a 1500 px element) | the browser widens the layout viewport on overflow, so `scrollWidth > innerWidth` was never true | probe compares against the requested width; negative control now detects it; both browsers re-run |
| DEF-09 | Evidence screenshots in "light" were dark and mobile shots were cropped | looking at the first screenshots | headless Edge ignored the colour-scheme flag and enforces a minimum window width | screenshots now use DevTools device emulation (true 375 px, forced scheme) |
| DEF-10 | The achievement label wrapped onto two lines on desktop ("Grades 9-11", "9-11 сыныптар") | looking at the full-page screenshots of the Beyond page with the real content (2026-12-07) | the label column was a fixed 7 rem, sized for four-digit years | column widened to 10 rem and the label set to `white-space: nowrap`; checked again in en, ru and kk, and `BC-01` re-run |
| DEF-11 | The university was abbreviated "КБТУ" / "ҚБТУ" in the footer and metadata but "KBTU" in the content | reading the real-content pages in all three languages | interface texts had been written before the facts were known | footer and page descriptions use "KBTU" in all three languages (the assignment asks for consistent terminology) |
| DEF-12 | The generated report and `04_Demo.txt` printed the date 2026-12-06, but on the student's computer it was already 2026-12-07 (after the deadline) | reading the package after the first full build with the real content | the generator used `toISOString()`, which is UTC, and the student's time zone is UTC+5 | dates are now written in local time together with the time zone (cover page: date, time and "UTC+5"); the exchange log keeps its UTC timestamps, always labelled "UTC" |
| DEF-13 | Right after the public address was put into `siteUrl`, two tests failed: T-04 (four `hreflang` alternates instead of three) and T-10 (the canonical link was reported as a "third-party resource") | `node --test tests/` after setting `siteUrl` to the InfinityFree address (2026-12-07) | both tests had only been run while `siteUrl` was empty, where a page has no `x-default`, no canonical link and no absolute URL; the pages were right, the tests were not | T-04 now expects the exact set of alternates (languages plus `x-default`) and that every alternate and the canonical link is on the site's own address; T-10 allows an absolute URL only in canonical/alternate metadata on that address; new test T-23 keeps the "no address yet" build covered. Negative control: a canonical link on a foreign host fails T-04 and T-10, a missing `x-default` fails T-04 |
| DEF-14 | After the upload the host stored and served a **different portrait file**: 42,636 bytes instead of 30,574, with the comment `CREATOR: gd-jpeg v1.0 (using IJG JPEG v62), quality = 90` and another colour subsampling (4:4:4 instead of 4:2:0); the pixel size (480 x 600) is the same. The first run of the new byte comparison reported `FAIL ... 32 identical; different or missing: assets/img/portrait.jpg (status 200)` | `tools/check-deployed.mjs --compare dist` (SHA-256 of every file), then a look at the JPEG segments in the browser | the host re-encodes uploaded JPEG files (observed; no documentation found, and not proven from the outside). The evidence: the comment is the signature of PHP's GD library, which none of our tools writes; the ETag size and the Last-Modified time show that the stored file itself differs; the upload script sent exact bytes against a mock FTP server and the build output was unchanged | not fixable on the site's side; the page is unaffected (no broken image, same size, no EXIF, only the host's comment). The tool now reports an image with the same pixel size and other bytes as a **warning with the numbers**, while code and text must still match byte for byte; negative controls: a changed CSS file and a JPEG with another width both fail. The first FAIL is kept in exchange E-11 |

The agentic code-review findings R-01..R-10 are listed in chapter 7.

## 6.5 Remaining quality notes

* `axe-core` or Lighthouse were **not** run: loading an external audit script into the pages was blocked by the working environment and would contradict the site's own policy; the custom in-page audit (`M-04`) and the automated markup tests replace it. The student should run Lighthouse in Chrome on the public URL and attach the report.
* Browser compatibility covers two Chromium browsers only.
* The client-side script has no unit tests; its behaviour is covered by the real-browser checks (review finding R-10, partly applied).

## 6.6 Security and dependability review

| Topic | Review | Status |
|---|---|---|
| HTTPS | the release build requires an `https://` site address; release pages upgrade `http:` to `https:` with a script; an optional redirect rule is prepared (commented) in `.htaccess`; mixed content is checked by `D-01` | done on the live site (2026-12-07): HTTPS with a trusted wildcard certificate valid until 2027-02-02, no mixed content, a real browser that opens `http://` ends on `https://`. **Not done on purpose:** a server-side redirect (no official rule for this host, a wrong rule could take the site down); there is no HSTS header |
| Input validation | the only input is the contact form: length limits, e-mail pattern, consent, line breaks removed from subject and name, `encodeURIComponent` for the draft; it never reaches a server, so there is no injection surface; content files are escaped by the template (`T-15`) | done |
| Secret handling | no secrets exist in the repository (`git grep` pattern scan of 85 tracked files on 2026-12-07, before publishing: 0 hits; the only e-mail-like strings are the placeholders `name@example.com` and `visitor@example.org`); `.gitignore` excludes `.env*` and key files; FTP and hosting passwords are never stored in the project; the package contains no passwords | done |
| Authentication | none, by design. Threat model below | done |
| Policy and headers | CSP in a `<meta>` and as a header; `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy` in `.htaccess` inside `<IfModule>` so an unsupported directive cannot break the site | done; delivery of all headers confirmed on the live site by `D-01` and by reading the headers in the browser |
| Graceful failure | custom multilingual 404; the whole site works without JavaScript; blocked `localStorage` is caught; clipboard failure falls back to selecting the text; the `.htaccess` file is conservative and has a documented "delete it if the host answers 500" fallback; the build fails loudly with explanations instead of publishing something half-finished | done |
| Backup of source files | full history in git ({{meta:commits}} commits), `02_Source.zip` made by `git archive`, and a remote copy on GitHub (<https://github.com/uudx/personal-site>, same commit hash as the local branch, checked with `git ls-remote`); the uploaded `dist/` can always be regenerated | done on 2026-12-07 |

**Threat model (no authentication).** Assets: the student's identity and reputation, visitors' browsers, the student's hosting, e-mail and GitHub accounts. There is no login, so there is no session or credential store to attack on the site itself.

| Threat | Control |
|---|---|
| Script injection through content (XSS) | escaping template; CSP without `unsafe-inline`; no `innerHTML` in the script (`T-10`) |
| Compromised third-party script, font or CDN | none used; `default-src 'none'` |
| Clickjacking | `frame-ancestors 'none'` and `X-Frame-Options: DENY` (headers only) |
| E-mail harvesting and spam | address not in the HTML; click-to-reveal; the form sends nothing |
| Leakage through photo metadata | metadata removed; `T-11`. The copy that the host re-encoded (DEF-14) was inspected on the live site: JFIF header and one comment from the host's image library, no EXIF, GPS or XMP block |
| Takeover of the hosting, FTP or e-mail account | unique strong passwords and two-factor authentication (owner action), FTP credentials never committed |
| Defacement through the host | source is backed up, the site can be re-uploaded from `dist/`; cannot be prevented on free hosting |
| Downgrade to HTTP, mixed content | https-only release build and links; `D-01` checks resources |
| Path traversal or crash of the preview server | fixed after review (R-01, R-02), regression tests `T-18` |

## 6.7 Manual user testing protocol with another person (M-01)

Procedure: choose one classmate or friend who has not seen the site; give them the public URL on their own phone and let them work without help; observe and write down remarks; do not explain the interface.

| Task | Success criterion | Result | Time | Remarks and problems |
|---|---|---|---|---|
| 1 Open the site and switch the language to Kazakh | reaches the Kazakh page | PENDING | | |
| 2 Find the name of the previous school | finds it in under 60 s | PENDING | | |
| 3 Open the menu on the phone and go to Projects | menu used without help | PENDING | | |
| 4 Fill the contact form and create an e-mail draft | draft opens, or errors are understood | PENDING | | |

Corrections made after the test (to be completed): none yet.
