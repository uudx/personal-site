# 7. AI-assisted workflow (Task 7)

The full prompts, complete responses and evaluations are in **`03_AI_Evidence.pdf`** (exchanges E-01 to E-11). This chapter summarises how the
assistant was used and what the student, and the tests, did about it.

## 7.1 Platform and way of working

| Item | Value |
|---|---|
| Vibe-coding platform | Claude Code (Anthropic), Claude desktop app, "Code" tab |
| Model | Claude Sonnet 5.5 (`claude-sonnet-5-5`) |
| Mode | one agentic session: the assistant reads the assignment, plans, writes files, runs the build and the tests, drives a real browser and commits |
| Student's input | the assignment PDF, a scope example, the name, a portrait photograph, short messages (E-01 to E-04) and, on 2026-12-07, the personal facts (E-09), the permission to create the GitHub repository (E-10) and, for the launch, the free InfinityFree address and login, which only the student could create (E-11) |
| Date | 2026-12-06 19:31 UTC onwards (the session ran past midnight local time and continued on 2026-12-07) |

## 7.2 The loop that was used

```
requirement or defect  ->  smallest change  ->  automated test (T-nn)  ->  real browser check  ->  commit
                                  ^                                                              |
                                  +------------------  review finding / failed check  ---------+
```

1. **Plan from the assignment.** The task list of the app mirrors the eight tasks of the PDF (E-01).
2. **Generate in small steps**, each one committed (chapter 4 shows the commit log): scaffold, generator, content, UI, tests, fixes, tools.
3. **Do not trust the first run.** The first real browser run exposed the blocked script (E-06, DEF-01); the first test run exposed four faulty tests (DEF-07).
4. **Ask for an independent look.** An agentic review of `build.mjs src tools tests` at high effort produced ten findings (E-07); each got a decision and a regression test.
5. **Measure, don't claim.** Claims in the report are tokens that are filled from real test output at build time: a test that was not run shows as `NOT RUN` or `PENDING`.

## 7.3 Accepted, corrected and rejected AI suggestions

| Type | Item | Where |
|---|---|---|
| Accepted | static pre-rendered pages per language; CSP with one hashed inline script; fixes for review findings R-01..R-09 | overview A-1..A-5, E-07 |
| Corrected | inline snippet escaped by the template, so the CSP hash did not match (C-1, E-06); BOM handling that used an invisible character (C-2, E-05, finding R-09); tests that had only ever run with an empty site address and a check that claimed to know what the server does about `http:` (C-3, E-11, DEF-13) | E-05, E-06, E-11 |
| Rejected | loading `axe-core` from a CDN into the page (blocked, not retried; own audit instead) (X-1, E-08); using the friend's site as a model (X-2, E-01) | E-08 |

## 7.4 Agentic review (summary)

Scope `build.mjs src tools tests`, level high, four angles (line-by-line scan, removed-behaviour auditor, cross-file tracer, conventions).

| Severity | Count | Examples |
|---|---|---|
| important | 4 | server crash on a malformed `%` URL; path traversal into a sibling folder; release gate that accepted non-https links; invisible content when printing |
| nit | 6 | missing docs script; heading without `{name}`; chooser did not remember the language; missing trailing-slash redirect; invisible BOM character; client script not unit-tested |

Result: nine fixed with tests T-18 to T-21, one partly applied (client script covered by real-browser checks instead of unit tests).

## 7.5 What the student must understand and be able to explain

The assignment says the student must be able to explain the code. The short guide `docs/demo-guide.md` lists, for each part (generator,
templates, content files, CSS tokens, the script, the tests, the CSP hash, the language folders), what it does in two or three sentences and which file to open.
The student should read it, open the files, change something small (for example a heading) and rebuild before the checkpoint.

## 7.6 Risks of AI-generated code seen in this project

| Risk | What happened | Control |
|---|---|---|
| Plausible but unverified | CSP hash looked right, browser refused the script | real-browser run; test T-10 on the exact snippet |
| Platform habits | PowerShell wrote a BOM into JSON | tolerant reader; rule in `AGENTS.md` |
| Optimistic checks | the overflow probe could not fail on emulated phones (DEF-08) | negative control: inject a 1500 px element and see the probe fail |
| Silent assumptions about the real world | "the tests run with an empty address" (DEF-13) and "the file on the server is the file that was sent" (DEF-14: the host re-encoded the portrait JPEG, and a perfect-looking page hid it) | run the checks on the real address; compare every file with the build byte for byte; record what the host does and what is only inferred (E-11) |
| Fabrication of personal content | none were invented; the assistant polished the facts given by the student and left out what was not said (for example no skills, ranks or calendar years were added) | placeholders until the facts arrived, release gate (T-19), source table in chapter 2.7 |
| Supply chain | proposal to inject a CDN script | blocked; no runtime third-party code (rule 4 in `AGENTS.md`) |
| Same-model review | author and reviewer are the same model | manual tests, peer test and screen-reader walkthrough are assigned to humans (chapter 6) |

## 7.7 Honest limits of this evidence

* The student typed eight messages (E-01 to E-04, E-09, E-10 and two in E-11) and clicked five suggested answers (the branch name, "Пришлю факты", and three in E-11). The remaining exchanges are the assistant's own debugging steps, a review, and a refused action, quoted from the session record.
* The assistant never saw the FTP password: the student typed it at a hidden prompt of the upload script (E-11). The assistant did not try to pass the CAPTCHA of the host's registration page; the student did the registration.
* Everything is quoted from the transcript of one session. No exchange from another chat tool is included, and none was invented.
* The conversation can go on (fixing what the peer test, the screen-reader walkthrough and the phone test find); append further exchanges as `docs/ai-log/E-12-*.md`, etc., and rebuild the PDFs (E-11 is the InfinityFree deployment).
