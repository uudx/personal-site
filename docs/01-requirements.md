# 1. Requirements baseline and Agile plan (Task 1)

## 1.1 Purpose and sources

The product is an original, trilingual (Kazakh, Russian, English), responsive and accessible personal website for a KBTU student. The requirement sources are: the TSIS #01 assignment text (brief, boundaries, required content, definition of done) and the user's instructions in chat (name, photograph, "work for me, show what photos are needed"). The requirement IDs were assigned at the start of the build and are the same IDs that appear in the test names, which is what makes the trace in chapter 6 possible. Honest note on chronology: this chapter was written down after the first working build, so it records the baseline the code was tested against; a formal baseline approval by the teacher (Checkpoint #01) has not happened yet.

## 1.2 Target audience and user goals

| Audience | What they want from the site | Consequence for the design |
|---|---|---|
| Reviewer (teacher, teaching assistant) | Verify that the content is complete, truthful, three-language, accessible and that the engineering evidence exists | all required sections reachable in one click; every page exists in every language; stable, testable structure |
| Recruiter or internship host | Understand quickly who the student is, what they studied and built, and how to make contact | short introduction on the home page, evidence-based projects page, safe contact method |
| Peer or visitor on a phone | Read in their own language on a small screen without zooming or sideways scrolling | mobile-first layout, language switch in the header on every page, system fonts, small pages |
| Visitor using keyboard or screen reader | Navigate without a mouse and understand the structure | skip link, landmarks, one `h1` per page, visible focus, labelled form fields |

## 1.3 Scope, constraints, risks and exclusions

**In scope.** Seven pages (home, education, learning, beyond class, projects, plans, contact) in three languages; language chooser and multilingual 404; contact by e-mail draft; privacy statement and accessibility note; static hosting on InfinityFree; automated and manual tests; documentation.

**Constraints.**

* Individual work; content must be truthful; nothing private may be published (no phone, address, ID numbers, grades, documents).
* Hosting: InfinityFree free plan with a free subdomain; nothing may be bought. A free host serves static files with Apache; it may refuse some `.htaccess` directives and it can challenge non-browser clients, so the site must not depend on server features.
* Development machine: Windows, Node.js 20, no network installs wanted; therefore **zero npm dependencies**.
* Time: a single working session; the plan therefore uses short iterations.

**Exclusions (decided on purpose).**

* No authentication and no restricted area. The assignment gives no credit for cosmetic login pages and asks that private photos live in authenticated areas only; the simplest secure answer is to publish no private material at all, so there is nothing to protect. A threat model for the absence of authentication is in section 6.6.
* No backend, database, comments, analytics, cookies, advertising, or third-party scripts and fonts.
* No additional languages beyond kk, ru, en (optional in the assignment).

**Risks.**

| ID | Risk | Likelihood / impact | Response |
|---|---|---|---|
| RK-01 | Personal facts are wrong or invented by the AI assistant | high / high | no personal fact is generated: every statement comes from the owner's own message (chapter 2.7, exchange E-09); anything unknown stays a visible `TODO:` placeholder, and the release build refuses placeholders (`T-16`) |
| RK-02 | Oversharing of private data | medium / high | classification table (chapter 2); automated privacy test `T-11` |
| RK-03 | Hosting limits (HTTPS, `.htaccess` error 500, browser check for bots) | medium / medium | conservative `.htaccess`, CSP also as `<meta>`, documented fallback and manual checklist (chapter 8) |
| RK-04 | Translation errors in Kazakh or Russian | medium / medium | parity test `T-03`; the owner must proofread (open item) |
| RK-05 | Similarity with other students' sites | low / very high | design and code written from scratch; no reused templates (section 3.6) |
| RK-06 | Accessibility regressions | medium / medium | tests `T-08`, `T-09`, `BC-04`, in-page audit |
| RK-07 | Time pressure leads to untested claims | high / medium | the report states only executed results; pending items are labelled |

## 1.4 Functional requirements

| ID | Requirement | Verified by |
|---|---|---|
| FR-01 | The home page gives a short introduction, at-a-glance facts, links to all pages and a clear language selector | T-01, T-02 |
| FR-02 | The education page presents KBTU, the major and the previous high school | T-02 |
| FR-03 | The learning page presents completed subjects with descriptions and skills; subjects can be filtered by category | T-02, M-03 |
| FR-04 | The beyond-class page presents hobbies, achievements and extracurricular activities | T-02 |
| FR-05 | The projects page presents projects with their real status; links only when safe (https, `rel="noopener noreferrer"`) | T-02, T-10, T-19 |
| FR-06 | The plans page presents future study and career plans | T-02 |
| FR-07 | The contact page gives a contact method that exposes no unnecessary data, a short privacy statement and an accessibility note | T-02, T-11 |
| FR-08 | Every page has a language switch that leads to the same page in the other two languages; the root page is a language chooser that works without JavaScript | T-05, T-17, BC-03 |
| FR-09 | All pages share the same seven navigation links and mark the current page | T-06, BC-02 |
| FR-10 | The contact form validates input client-side with localized messages and produces an e-mail draft; it never posts to a server | T-14, BC-05 |
| FR-11 | Every page declares its language and UTF-8 and has a unique title, description and `hreflang` alternates | T-04, T-23 |
| FR-12 | Unknown URLs show a multilingual 404 page; the preview server and the host behave alike | T-17, T-18 |
| FR-13 | Motion is an enhancement only and is disabled when the visitor asks for reduced motion | T-13 |

## 1.5 Non-functional requirements

| ID | Category | Requirement | Verified by |
|---|---|---|---|
| NFR-01 | Responsiveness | Every page is usable from 320 px to 1280 px and above without horizontal scrolling; controls are at least 24 x 24 px | BC-01 |
| NFR-02 | Usability | Same navigation everywhere; any page is at most two clicks from any other; language switch on every page; skip link | T-06, BC-04 |
| NFR-03 | Accessibility | WCAG 2.2 AA as the target: contrast 4.5:1 (3:1 for large text and UI), keyboard operation, visible focus, landmarks, one `h1`, alternative text, labelled fields | T-08, T-09, BC-04, M-04 |
| NFR-04 | Privacy | No phone, address, ID, grades or documents; e-mail address not present in the HTML (obfuscated, revealed on click); no cookies or analytics; photograph without metadata | T-11 |
| NFR-05 | Security | Content-Security-Policy without `unsafe-inline` (one hashed inline script), no third-party code, XSS-safe templating, no secrets in the repository, HTTPS | T-10, T-15, D-01 |
| NFR-06 | Performance | HTML + CSS + JS below 100 KB gzip per page; no web fonts; images with fixed dimensions | T-12 |
| NFR-07 | Maintainability | Content separated from presentation; one source for three languages; zero dependencies; one command runs all checks; documented commands | T-03, T-16, `npm test` |
| NFR-08 | Multilingual quality | The three content files have identical structure; no UI string is left untranslated | T-03 |

## 1.6 User stories and acceptance criteria

Format: **Given / When / Then**. Each criterion has a stable ID and is traced to tests in chapter 6.

**US-01** As a *reviewer*, I want to open the site in my own language, so that I can read everything without translation tools.

* **AC-01** Given I open the root address, When I choose a language card (or my browser prefers one), Then I arrive at `/<lang>/index.html` whose `<html lang>` is that language.
* **AC-02** Given I am on any page, When I use the language switch, Then I arrive at the same page in the chosen language.
* **AC-03** Given JavaScript is disabled, When I open the root address, Then I still see links to all three languages and can use them.

**US-02** As a *reviewer*, I want to find education, subjects, achievements, projects and plans quickly, so that I can verify the brief.

* **AC-04** Given any page, When I look at the header, Then the same seven navigation links are present and the current page is marked.
* **AC-05** Given the content files, When the site is built, Then each required content type exists in all three languages with identical structure.
* **AC-06** Given the learning page, When I pick a category, Then only matching subjects remain visible and the count is announced politely to assistive technology.

**US-03** As a *visitor on a phone*, I want the layout to fit my screen, so that I do not zoom or scroll sideways.

* **AC-07** Given a viewport between 320 and 1280 px, When any page loads, Then there is no horizontal scroll, exactly one `h1`, no broken image and no console error.
* **AC-08** Given a narrow viewport and JavaScript, When I tap the menu button, Then the navigation opens and closes, `aria-expanded` follows, and Escape closes it and returns focus to the button.
* **AC-09** Given any page, When it is rendered, Then every visible control is at least 24 x 24 px.

**US-04** As a *keyboard or screen-reader user*, I want a clear structure, so that I can navigate without a mouse.

* **AC-10** Given a page has just loaded, When I press Tab once, Then the skip link receives focus and activating it moves focus to the main content.
* **AC-11** Given any page, Then it has exactly one `h1`, no skipped heading level, labelled landmarks, alternative text for images and labels for all form controls.
* **AC-12** Given the light or dark colour scheme, Then text contrast is at least 4.5:1 (3:1 for large text and UI components) and focus is visible.
* **AC-13** Given I prefer reduced motion, Then no animation or transition plays.

**US-05** As a *recruiter*, I want to contact the student safely, so that I can reach them without the site exposing private data.

* **AC-14** Given the contact form, When I submit it empty or invalid, Then localized errors are shown per field with a summary and focus moves to the first invalid field.
* **AC-15** Given valid input and consent, When I submit, Then my mail application opens with a draft and no network request is made by the page.
* **AC-16** Given any built page, Then no plain e-mail address, phone number or ID number appears in the HTML; the address is revealed only on request.

**US-06** As the *owner*, I want the build to refuse unfinished or unsafe content, so that I never publish placeholders by accident.

* **AC-17** Given a release build, When a placeholder, a missing contact method, a non-https site address or a non-https link is present, Then the build fails with a clear message.
* **AC-18** Given the language files, When they differ in structure or the `{name}` token of the home heading is missing or repeated, Then the build fails.
* **AC-19** Given a fresh checkout with Node 20, When I run `npm test`, Then all automated checks run without installing packages.

**US-07** As a *security-minded reviewer*, I want the site to be hardened, so that it cannot be abused.

* **AC-20** Given any page, Then the policy forbids third-party and inline code except one hashed snippet, there are no inline event handlers, and external links carry `rel="noopener noreferrer"`.
* **AC-21** Given hostile text in a content file, When the page is rendered, Then it is escaped and cannot inject markup.
* **AC-22** Given an unknown URL, Then the visitor gets HTTP 404 and a multilingual page with links home; the preview server never crashes or leaks files outside the site.
* **AC-23** Given the public address, Then the site is served over HTTPS and every page, link and asset resolves.

**US-08** As a *visitor on a slow connection*, I want small pages, so that they load quickly.

* **AC-24** Given any page, Then HTML + CSS + JS total below 100 KB gzip and no web font is downloaded.

**US-09** As the *owner*, I want an independent person to try the site, so that usability problems I cannot see are found.

* **AC-25** Given a first-time user, When they are asked to find the previous school, switch to Kazakh and open the contact form, Then they succeed without help and their remarks are recorded.

## 1.7 Prioritised backlog (MoSCoW)

| ID | Item | Priority | Requirements | Iteration | Status |
|---|---|---|---|---|---|
| BL-01 | Static site generator, content files for 3 languages, parity check | Must | NFR-07, NFR-08 | 1 | done |
| BL-02 | Seven pages with shared layout and navigation | Must | FR-01..FR-09 | 1 | done |
| BL-03 | Language chooser, language switch, 404 page | Must | FR-08, FR-12 | 1 | done |
| BL-04 | Release gate (placeholders, contact, https) | Must | NFR-07, AC-17 | 1 | done |
| BL-05 | Responsive CSS, dark and light scheme, motion | Must | NFR-01, FR-13 | 2 | done |
| BL-06 | Progressive-enhancement script (menu, filter, form) | Must | FR-10, AC-06, AC-08 | 2 | done |
| BL-07 | Automated tests and real-browser checks | Must | all | 2 | done |
| BL-08 | Security hardening (CSP, escaping, headers) | Must | NFR-05 | 2 | done |
| BL-09 | Agentic code review and corrections | Must | NFR-07 | 2 | done |
| BL-10 | Owner fills in the real personal facts and proofreads kk/ru | Must | RK-01, RK-04 | 3 | **open** |
| BL-11 | Deploy to InfinityFree, test the public URL | Must | NFR-05, AC-23 | 3 | done 2026-12-07 (D-01, D-02); the real-phone test D-03 is still open |
| BL-12 | Manual test with at least one other person | Must | AC-25 | 3 | **open** |
| BL-13 | Reflection (400-600 words) after launch | Must | Task 8 | 3 | draft written, owner to confirm |
| BL-14 | Screen-reader walkthrough (NVDA or VoiceOver) | Should | NFR-03 | 3 | **open** |
| BL-15 | Additional language | Could | - | - | not planned |
| BL-16 | Custom domain | Won't | - | - | no purchases allowed |

## 1.8 Iterations and supervision checkpoints

| Iteration | Goal | Contents (commit evidence in `git log`) |
|---|---|---|
| 1 Walking skeleton | A buildable trilingual site | scaffold and licence; generator with escaped templates and release gate; content files kk/ru/en; portrait |
| 2 Experience and hardening | A site that is pleasant, accessible, secure and tested | responsive stylesheet and script; automated tests T-01..T-17; browser verification and defect fixes DEF-01..DEF-05; agentic review fixes R-01..R-10; tests T-18..T-22; browser-check, screenshot and deployed-site tools; documentation |
| 3 Launch | A public, verified site | owner content, public address in `siteUrl` (tests made address-aware, T-23), FTP upload, deployed checks D-01 and D-02 on the live site; still open: real-phone test, peer test, reflection |

Teacher checkpoints are real meetings and cannot be filled in by the tool. This table must be completed by the student after each checkpoint; the left side shows what was prepared for it.

| Checkpoint | Prepared evidence | Held on | Teacher feedback | What changed afterwards |
|---|---|---|---|---|
| #01 Requirements approval | this chapter, chapter 2 | not held yet | | |
| #02 Design approval | chapter 3, diagrams, wireframes | not held yet | | |
| #03 Prototype review | local build, repository structure, risks (1.3) | not held yet | | |
| #04 Quality review | chapter 6, defect log, agentic review (chapter 7) | not held yet | | |
| #05 Launch review | chapter 8, public URL, reflection | not held yet | | |
