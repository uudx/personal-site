# TSIS #01: Vibe-Coded Personal Website

**Software Engineering, KBTU. Teacher-Supervised Individual Study #01.**

| | |
|---|---|
| Student | Amambay Nurzhan (the website shows the name as "Nurzhan Amambay") |
| E-mail subject | Software Engineering - TSIS #01 - Amambay Nurzhan |
| Public HTTPS URL (InfinityFree) | {{meta:siteUrl}} |
| Uploaded to InfinityFree | {{meta:launch}}: {{meta:launchResult}} |
| Source repository (GitHub) | {{meta:repoUrl}} |
| Final commit | `{{meta:commit}}`{{meta:dirty}} |
| Branch / tag | {{meta:branch}} / {{meta:tag}} (commits in history: {{meta:commits}}) |
| Vibe-coding platform | Claude Code (Anthropic), model Claude Sonnet 5.5 (`claude-sonnet-5-5`), Claude desktop app with its built-in browser pane |
| Languages | Kazakh (kk), Russian (ru), English (en) |
| Automated tests | {{meta:testsPassed}} of {{meta:testsTotal}} passed in the run that produced this report ({{meta:date}}, Node {{meta:node}}) |
| Report generated | {{meta:dateTime}} (local time of the student's computer) by `node tools/build-docs.mjs` |

## Package contents

| File | Content |
|---|---|
| `01_Report.pdf` | this document: requirements, backlog, ethics, design, traceability, test evidence, launch evidence, reflection |
| `02_Source.zip` / repository link | complete source, `README.md`, `AGENTS.md`, diagram sources (`docs/diagrams/*.mmd`), `LICENSE` |
| `03_AI_Evidence.pdf` | AI exchanges with prompts, responses and my evaluation |
| `04_Demo.txt` | public URL, repository link, commit, known limitations (no credentials: the site has no login) |

## Status of this package at generation time

Anything listed here is **not finished**. The report states results only for work that was actually executed; open items are marked PENDING or NOT RUN and are never presented as done.

{{status}}

## How to read the evidence

* Every requirement has a stable ID: `FR-xx` functional, `NFR-xx` non-functional, `US-xx` user story, `AC-xx` acceptance criterion, `BL-xx` backlog item, `T-xx` automated test, `BC-xx` real-browser check, `M-xx` manual test, `D-xx` deployed-site check, `DEF-xx` defect, `R-xx` agentic-review finding, `E-xx` AI exchange.
* Results in the traceability tables are filled in by the report generator from a real run of the test suite and from the stored browser-check files. They are not typed by hand.
* The source of this report is Markdown in `docs/`; it is rebuilt with `node tools/build-docs.mjs`.
