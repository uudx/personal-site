# TSIS #01 - AI evidence (Task 7)

**Student:** Amambay Nurzhan - **Course:** Software Engineering, KBTU - **Final commit:** `{{meta:commitShort}}` - **Generated:** {{meta:date}}

## 1. Tool, model and how this evidence was obtained

| Item | Value |
|---|---|
| Vibe-coding platform | Claude Code (Anthropic), used inside the Claude desktop app, "Code" tab |
| Model | Claude Sonnet 5.5 (`claude-sonnet-5-5`) |
| Working mode | One long **agentic session**: the student writes short messages, the assistant plans, edits files, runs commands, opens a real browser and reports back |
| Session length | 2026-12-06 19:31 UTC to the time this file was generated (about 3 hours of wall-clock time; the session was continued five times after the context window filled up; the student sent the personal facts at 21:20 UTC, which is 02:20 on 2026-12-07 local time; the site was uploaded at 22:16 UTC, which is 03:16 local time) |
| Recorded tool calls | more than 700 unique tool calls, counted from the transcript by tool-use id at 22:36 UTC, when this file was last updated: 720 in total (Edit 185, browser tools 101, Read 88, Bash 84, Write 80, PowerShell 70, Grep 55, app tools 28, others 29) |
| Source of the quotations | the session transcript file kept by Claude Code (`.jsonl`). Every prompt and response below was copied from it, not written afterwards from memory |

### What an "exchange" is in this project

The assignment asks for at least six prompt/response exchanges. In this session the student typed **only eight messages**
(E-01 to E-04, E-09, E-10 and the two typed ones of E-11, copied word for word, including the spelling mistakes) and clicked five suggested answers (the branch name in E-01,
"Пришлю факты" in E-09, and "Давай InfinityFree", "Аккаунт создан" and "Пароль введён" in E-11). The rest of the work is the assistant acting on its
own inside the same run, and a few of those actions are real prompt/response pairs of a different kind:

* **E-05 and E-06** are the assistant's own debugging exchanges: the "prompt" is a tool call, the "response" is what the
  computer or the browser returned, quoted completely.
* **E-07** is the agentic code review: the review instruction (a built-in Claude Code skill) is quoted in full and the
  complete list of ten findings is the response.
* **E-08** is a suggestion that was **rejected**: a tool call that was blocked by the permission system and was not repeated.
* **E-09** is the student's message of 2026-12-07 with the personal facts and the request to launch through GitHub, and what the assistant did with it (including where it had to say "no" to a request because the assignment says otherwise).
* **E-10** is the student's permission to create the GitHub repository and upload the code, the tool calls that did it, a push that was rejected at the first attempt, and the check that proved the result.
* **E-11** is the launch on InfinityFree: three suggested answers and two typed messages of the student ("I can't get past the CAPTCHA", then the address and the login), the CAPTCHA that the assistant did not bypass, the FTP upload in which the student typed the password at a hidden prompt, and the checks of the live site, including a defect (DEF-14) that only a byte comparison could find.

Nothing in this folder was invented to reach the number six. Where the "prompt" is not typed by the student, the file says so.
The student is the author of the idea (one site, three languages, own facts), the assistant is the author of the code; see
section 4 and the student's declaration at the end.

## 2. Index of exchanges

| ID | Kind | Prompt from | What it was about | Outcome |
|---|---|---|---|---|
| E-01 | student prompt | student | the whole assignment, PDF and a friend's site as an example | plan, repository, generator, content, UI, tests |
| E-02 | student prompt (sent mid-run) | student | "tell me if photos are needed" | accepted: promised a final list, built placeholders |
| E-03 | student prompt (sent mid-run) | student | "my name is Amambay Nurzhan" | accepted: name wired into config, title, reports |
| E-04 | student prompt + image (sent mid-run) | student | "can you put this photo in" | accepted: image optimised and placed, alt text in 3 languages |
| E-05 | debugging | tool call | build failed after a PowerShell command saved JSON with a byte-order mark | accepted, later **corrected** (R-09) |
| E-06 | debugging | browser console | the browser blocked the only inline script (Content-Security-Policy) | fixed, regression test T-10 |
| E-07 | agentic review | built-in review skill | review of `build.mjs src tools tests`, high effort | 10 findings: 9 accepted, 1 partly applied |
| E-08 | rejected suggestion | tool call | load axe-core from a CDN to audit accessibility | **rejected** by the permission system; replaced by an own audit |
| E-09 | student prompt (next day) | student | personal facts for the site, and "let's launch through GitHub" | facts accepted and written in three languages; GitHub used for the repository only, hosting stays InfinityFree as the assignment requires |
| E-10 | student prompt (sent mid-run) | student | "I have logged in, you can create and upload" | accepted: public repository created, code pushed and verified (commit hash compared on both sides); first push rejected, second accepted |
| E-11 | student answers (2 typed, 3 clicked) | student | "let's do InfinityFree", the CAPTCHA, the address and the login, "password entered" | account created by the student (the CAPTCHA was **not** bypassed); 34 of 34 files uploaded by FTP and checked live over HTTPS; defects DEF-13 (tests) and DEF-14 (host re-encoded a JPEG) found and recorded |

## 3. Accepted, corrected and rejected suggestions (assignment T7)

### Accepted (at least three required)

| # | Suggestion | Why it was accepted | Evidence |
|---|---|---|---|
| A-1 | Build the site with a zero-dependency Node generator that pre-renders `/kk/`, `/ru/`, `/en/` pages (instead of a client-side translation script) | works without JavaScript, search engines and screen readers get the right `lang`; InfinityFree only needs static files | `build.mjs`, test T-02, T-03; design decision D-1 in chapter 3 |
| A-2 | Put the Content-Security-Policy in a `<meta>` tag and an `.htaccess` header with the SHA-256 hash of the single inline script | the free host gives no server configuration, and the hash allows one tiny script without `unsafe-inline` | T-10; chapter 6, security review |
| A-3 | Review finding R-01/R-02 (dev-server crash on `%` and path traversal into a sibling folder) | reproduced with a real request before fixing; both were real defects | E-07, tests T-18 (4 cases) |
| A-4 | Review finding R-03 (release build must reject links that are not `https://` and a missing photo file) | prevents publishing a broken or unsafe link | E-07, test T-19 |
| A-5 | Review finding R-04 (print stylesheet shows content that fades in on scroll) | real usability defect when printing or saving as PDF | E-07, test T-20 |

### Corrected (at least one required)

| # | What was wrong in the first version | How it was corrected |
|---|---|---|
| C-1 | The first inline snippet was written through the HTML-escaping template; quotes became `&#39;`, so its SHA-256 no longer matched the policy and the **browser refused to run it** (E-06). The mistake was found only by opening the page in a real browser. | The snippet is emitted unescaped with `raw()`, and test T-10 now requires the exact snippet text and hash. Console is clean in the real-browser check (BC-01). |
| C-2 | The first fix for the byte-order-mark error (E-05) only made `JSON.parse` tolerant by stripping an *invisible literal character* inside the source file. Review finding R-09 pointed out that this is invisible to the next editor. | Replaced with the explicit class `/^\p{Cf}/u` and a comment; test helper updated. |
| C-3 | The tests T-04 and T-10 had only ever run with an empty site address and failed (2 of 26) the moment the real address was set; and the first draft of the live-site check said "the server sends no redirect", which the check cannot know (E-11). | Tests made address-aware plus a new test T-23 for the "no address yet" build, both proved by a negative control (DEF-13); the check now says only what is known: `.htaccess` has no redirect rule, and the page script or the browser itself moves `http:` to `https:`. |

### Rejected (at least one required)

| # | Suggestion | Why it was rejected |
|---|---|---|
| X-1 | Inject `axe-core` from `cdn.jsdelivr.net` into the page to run an automated accessibility audit (E-08) | The permission system of Claude Code blocked it as "undermining oversight" (executing third-party code downloaded at run time inside the browser). It was **not** retried by another route. The audit was done with own in-page checks instead (contrast of every visible text, target size, `lang`, one `h1`, labels, skip link). The limitation is stated in chapter 6: no axe-core run. |
| X-2 | Copying structure or text from the friend's site that the student attached | Rejected from the start: the assignment fails identical sites. The example was used only to judge the expected **size** of the work (number of pages and sections); none of its code, text, layout or palette was used. |

## 4. Division of work and responsibility

| Done by the assistant (Claude Code) | Must be done and owned by the student |
|---|---|
| Architecture proposal, code, tests, documentation drafts, diagrams, screenshots, checks in Edge and Chrome | Supplying the true personal facts, photos and contact data; permission of every person shown |
| Kazakh and Russian text drafts | Proofreading the Kazakh and Russian text (the assistant is not a native-level reviewer) |
| Commit messages and commit structure; the steps of the GitHub upload (repository form, remote, push, verification: E-10) | Deciding what is published and signing in to GitHub personally (the assistant never handles the password); the student asked for the upload |
| Instructions for deployment; the FTP upload script (`tools/upload-infinityfree.ps1`) and the checks of the live site (E-11) | Creating the InfinityFree account and passing its CAPTCHA, choosing the subdomain, typing the FTP password at the hidden prompt (the assistant never saw or asked for it), deciding to launch |
| Test design and automation | The usability test with another person and the screen-reader walkthrough (see chapter 6, PENDING) |
| This evidence file | Reading it, correcting it and being able to explain every part of the code at the checkpoint and the demo |

## 5. Student declaration (to be completed by the student)

> I have read this document, the report and the source code. The facts about me on the site are true. I can explain the
> main parts of the code. I understand that parts of the work were generated by an AI assistant and that this is disclosed here.
>
> Name: Amambay Nurzhan - Signature / date: ______________________

## 6. Open points for the final package

{{status}}
