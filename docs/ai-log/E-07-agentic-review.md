# E-07 - Agentic code review (review instruction + complete result, 2026-12-06 20:06-20:08 UTC)

**Prompt author:** not typed by the student: the assistant started the built-in Claude Code review skill on its own work, as the assignment asks for an "agentic review".
**Tool/model:** Claude Code, skill `code-review`, Claude Sonnet 5.5, level **high**, target `build.mjs src tools tests`.
The review ran in the same context window, with four inline angles (line-by-line scan, removed-behaviour check, cross-file tracing, conventions) and no sub-agents.

## Prompt (the review instruction, verbatim from the session record)

```text
Review target: `build.mjs src tools tests`

`high effort → 4 inline angles (bugs + conventions) → dedup (no verify) → ≤10 findings`

You are reviewing for **recall** at high effort: catch every real bug a careful
reviewer would catch in one sitting. At this level, catching real bugs matters
more than avoiding false positives. Err on the side of surfacing.

## Phase 0 — Gather the diff

Unless a review target is named above, run `git diff origin/HEAD...HEAD` by
itself, exactly as written, to get the unified diff under review: the whole branch
against the default branch. Only if that fails, or it and `git diff HEAD` both
print nothing, run `git diff main...HEAD`, with the default branch's name in place
of `main` if it has another (`git branch -a` lists the branches), or
`git diff HEAD~1` if you can't tell the base. Three forms need permission, so
never write them: `@{upstream}` or `@{u}` next to `..` or `...`, commands
grouped in parentheses, and shell variables such as `$?`. If there are
uncommitted changes, or the range diff is empty, also run `git diff HEAD` and
include the working-tree changes in scope — the review often runs before the
commit. If a PR number, branch name, or file path was passed as an argument,
review that target instead. Treat this diff as the review scope.

## Phase 1 — Find candidates (3 correctness angles + 1 conventions angle, up to 6 each)

Run **4 independent finder angles** in sequence yourself, in THIS context — do NOT spawn subagents for them. Each
surfaces **up to 6 candidate findings** with `file`, `line`, a short
`summary`, and a concrete `failure_scenario`.

### Angle A — line-by-line diff scan

Read every hunk in the diff, line by line. Then Read the enclosing function for
each hunk — bugs in unchanged lines of a touched function are in scope (the PR
re-exposes or fails to fix them). For every line ask: what input, state, timing,
or platform makes this line wrong? Look for inverted/wrong conditions,
off-by-one, null/undefined deref, missing `await`, falsy-zero checks,
wrong-variable copy-paste, error swallowed in catch, unescaped regex metachars.

### Angle B — removed-behavior auditor

For every line the diff DELETES or replaces, name the invariant or behavior it
enforced, then search the new code for where that invariant is re-established.
If you can't find it, that's a candidate: a removed guard, a dropped error
path, a narrowed validation, a deleted test that was covering a real case.

### Angle C — cross-file tracer

For each function the diff changes, find its callers (Grep for the symbol) and
check whether the change breaks any call site: a new precondition, a changed
return shape, a new exception, a timing/ordering dependency. Also check callees:
does a parallel change in the same PR make a call unsafe?

### Conventions (CLAUDE.md)

Find the CLAUDE.md files that govern the changed code: the repo-root CLAUDE.md,
plus any CLAUDE.md or CLAUDE.local.md in a directory that is an ancestor of a
changed file (a directory's CLAUDE.md only applies to files at or below it).
Search for them in a command of its own, not on the `git diff` line, with every
pattern quoted. Read each one that exists. The user-level ~/.claude/CLAUDE.md
governs too, but take it only from your context, where the session puts it if it
exists: if it isn't shown there, skip it, and never search for it, list it or
read it. Then check the diff for clear violations of the rules these files state.

Only flag a violation when you can quote the exact rule and the exact line
that breaks it — no style preferences, no vague "spirit of the doc"
inferences. In the finding, name the CLAUDE.md path and quote the rule so the
report can cite it. If no CLAUDE.md applies, return nothing for this angle.

Conventions candidates use the same `file`/`line`/`summary` shape; in
`failure_scenario`, state which CLAUDE.md rule is broken instead of a crash.
Correctness bugs always outrank conventions findings when the output cap
forces a cut.

Pass every candidate with a nameable failure scenario through — finders that
silently drop half-believed candidates are the dominant cause of misses.

## Phase 2 — Dedup only (no verify)

Pool all candidates. Dedup near-duplicates only (same defect, same location, same reason → keep one). Do NOT run verifiers; do NOT re-judge. Give each finding that is left its `severity`, as Output defines it. Sort by severity.

## Output

Target **at least 5 findings**. If fewer genuine findings exist, emit what you have — do not invent to hit the floor.

Call the ReportFindings tool once to report this review's results
with `{level, findings}`. `findings` is at most 10 entries ranked
most-severe first; each entry has `file`, `line`, `summary`,
`short_summary` — the claim compressed to ≤60 characters, no rationale
or consequence clause — `failure_scenario`, `severity`, and `category` — a short kebab-case slug for the angle
that produced it (`correctness`, `conventions`, or a more specific slug like
`test-coverage` when one fits better) — plus `verdict` when a verify pass
produced one. If more than 10 survive, keep the 10 most severe. If
nothing survives, call it with an empty array. Do not also print
the findings as text, and do not create or publish an artifact of the review -
the tool call is the report.

Every object carries every key shown above. Its `severity` is one of:

- `important`: a bug that should be fixed before merging because this change
  adds it or makes it worse. If someone can hit it, a rare trigger does not
  lower the severity.
- `nit`: a minor issue, worth fixing but not blocking: a broken CLAUDE.md rule,
  or a bug that harms nobody, such as a misleading log line.
- `pre_existing`: a bug that exists in the codebase but that this change did
  not introduce. A bug in unchanged lines is `pre_existing` if the change only
  fails to fix it, and `important` if the change re-exposes it.

A severity only labels and orders a finding: never drop one for its severity.
When the limit forces a cut, cut the lowest-ranked first. Most severe means
`important`, then `pre_existing`, then `nit`.

Write each `summary` in two or three short sentences. Start with the problem as
a user of the code would see it. Next say where it happens and what sets it
off. End with "Fix:" and the change to make, or what to check if you are not
sure.

Beyond Phase 2's dedup, if the same mistake is repeated in several places,
report it once and name the other places in its `summary`. Different mistakes
stay separate findings, even when one change would fix them all.

In every ReportFindings call for this review, set `level` to `high`.


## If findings are fixed later

Whenever reported findings get fixed later in this session - the user asks you
to fix them, or later work fixes them incidentally - you MUST call ReportFindings again with the same findings, each
carrying an `outcome`: `fixed`, `no_change_needed` (the finding was wrong or
already handled), or `skipped` (real but not applied). Do not repeat the
findings as text.
Make that call immediately after the fixes land, before any prose summary; the
host UI's per-finding status updates only from it, and without it the findings
stay marked unresolved.
```

## Response (the complete ReportFindings payload, level `high`, 10 findings)

The first two tries of the reporting call were rejected by the tool's input validation (a field was longer than allowed, 20:08:06 UTC);
the third call was accepted ("10 findings reported", 20:08:19 UTC). The accepted payload follows word for word; only the
invisible character in finding 9 is written as `<U+FEFF>` so that it can be seen.

### R-01 - Malformed %-escape in URL crashes the dev server

* **File:** `tools/serve.mjs:26` - **severity:** important - **category:** correctness
* **Summary:** A request whose path contains an invalid percent escape kills the preview server. `resolveFile` calls `decodeURIComponent` outside its try/catch and the async request handler awaits it unguarded, so the URIError becomes an unhandled rejection and Node 20 exits. Fix: wrap the decode in try/catch and answer 400 (or fall through to the 404 page).
* **Failure scenario:** While `npm run serve` is running, `curl http://localhost:4173/%E0%A4%A` (or a scanner hitting `/%`) throws URIError: URI malformed inside the async handler; the process terminates with an unhandled rejection and the preview/browser tests lose their server.

### R-02 - Traversal guard accepts same-prefix sibling folders

* **File:** `tools/serve.mjs:28` - **severity:** important - **category:** security
* **Summary:** The guard `target.startsWith(DIST)` is a string-prefix test, so a normalized path that lands in a sibling directory such as `dist-old` or `dist2` is accepted and served. Fix: compare against `DIST + path.sep` (or use `path.relative` and reject results starting with `..`).
* **Failure scenario:** Server started from `<repo>/dist`; a raw request `GET /../dist-old/secret.txt` (sent with `curl --path-as-is`) normalizes to `<repo>/dist-old/secret.txt`, which starts with `<repo>/dist`, so the file outside the served root is returned.

### R-03 - Release gate does not validate link URLs or asset files

* **File:** `build.mjs:51` - **severity:** important - **category:** correctness
* **Summary:** `releaseProblems` only checks for TODO markers, a contact method and an https siteUrl. Project/contact link URLs without a scheme (e.g. `github.com/me/repo`) become relative links, `http:` or `javascript:` URLs are accepted, and a missing `cfg.photo.file` yields a broken `<img>`; none of this is caught because T-07 only runs on the dev content. Fix: in `releaseProblems` require every `url` to match `^https://`, and check that the configured photo file exists in `src/assets/img`.
* **Failure scenario:** Owner writes `"url": "github.com/nurzhan/site"` in kk/ru/en.json and runs `npm run build:release`; the build succeeds and the published link points to `/kk/github.com/nurzhan/site` (404).

### R-04 - Below-the-fold content prints/saves as invisible

* **File:** `src/assets/css/styles.css:1209` - **severity:** important - **category:** correctness
* **Summary:** Elements that are below the fold get `.will-reveal` (opacity 0) and only become visible when scrolled into view; there is no `@media print` override. Printing or saving the page as PDF without scrolling therefore drops most of the content. Fix: add `@media print { .will-reveal { opacity: 1; transform: none; } }`.
* **Failure scenario:** A visitor opens learning.html and presses Ctrl+P immediately: cards that were below the viewport at load are still `.will-reveal` and render with opacity 0, so the printed page/PDF shows only the first screen.

### R-05 - `npm run docs` points at a missing script

* **File:** `package.json:15` - **severity:** nit - **category:** correctness
* **Summary:** The `docs` script runs `node tools/build-docs.mjs`, but that file is not in the repository, so the command fails with MODULE_NOT_FOUND. Fix: add the generator or remove the script until it exists.
* **Failure scenario:** A reviewer follows the README and runs `npm run docs`: Node prints `Cannot find module tools/build-docs.mjs` and exits with code 1.

### R-06 - Home h1 split on {name} breaks on missing/repeated token

* **File:** `src/templates/pages.mjs:41` - **severity:** nit - **category:** correctness
* **Summary:** `p.h1.split('{name}')` assumes exactly one placeholder. With none, `after` is undefined and the name is appended after the whole sentence; with two, the text after the second placeholder is dropped. The parity check compares shape, not content, so it cannot detect this. Fix: validate that the placeholder occurs exactly once in `checkParity`/`releaseProblems`.
* **Failure scenario:** A translator edits ru.json `pages.home.h1` to a sentence without `{name}`: the page renders the sentence followed by the highlighted name and reads wrongly, with no build error.

### R-07 - Language picked on root chooser is not remembered

* **File:** `src/assets/js/main.js:38` - **severity:** nit - **category:** correctness
* **Summary:** Only `.lang-switch a` and `.read-in a` store the preference; the chooser cards (`.chooser-card`) are not in the selector, so a language picked on the root page is forgotten and the next visit is routed by browser language. Fix: add `.chooser-card` to the selector.
* **Failure scenario:** A visitor whose browser is set to English clicks the Kazakh card on `/`, later opens `/` again and is redirected to `en/index.html` rather than `kk/index.html`.

### R-08 - Dev server skips Apache's trailing-slash redirect

* **File:** `tools/serve.mjs:31` - **severity:** nit - **category:** correctness
* **Summary:** A request for `/kk` returns `kk/index.html` with status 200, so the page's relative links resolve against `/` and break; Apache (mod_dir) redirects to `/kk/`. Local testing therefore diverges from production. Fix: respond 301 to `<path>/` when the target is a directory and the URL lacks a trailing slash.
* **Failure scenario:** Developer opens http://localhost:4173/kk and clicks "Education": the browser requests `/education.html` and gets the 404 page, a failure that would not occur on the hosted site.

### R-09 - BOM stripped with an invisible literal character

* **File:** `build.mjs:14` - **severity:** nit - **category:** maintainability
* **Summary:** The regex contains a literal U+FEFF character; an editor or tool that strips BOMs silently turns it into `/^/`, removing the protection. The same is in tests/helpers.mjs line 10. Fix: write it as `/^<U+FEFF>/`.
* **Failure scenario:** After a Windows editor re-saves build.mjs and drops the invisible character, `readJson` no longer strips a BOM and the build fails again with `Unexpected token` on a BOM-prefixed site.config.json.

### R-10 - Client-side behaviour has no automated regression tests

* **File:** `tests/site.test.mjs:102` - **severity:** nit - **category:** test-coverage
* **Summary:** The menu, learning filter, form validation and mailto draft in main.js are verified only manually in the browser, and T-05 checks `.lang-switch` but not the home-page `.read-in` links. A regression in those paths passes `npm test`. Fix: extract pure functions (validation, language detection) into a module with unit tests and extend T-05 to the `.read-in` group.
* **Failure scenario:** A refactor breaks the email validation or the filter; all 17 tests stay green and the defect reaches the deployed site.

## Decision and result per finding

| ID | Decision | What was done | Evidence |
|---|---|---|---|
| R-01 | accepted | serve.mjs rewritten around an exported `resolveRequest()`; malformed escapes and NUL bytes answer 400 | T-18 (4 cases) |
| R-02 | accepted | traversal guard now uses `path.relative` (a sibling folder with the same prefix is rejected) | T-18 |
| R-03 | accepted | release gate checks that every link is `https://host.tld`, that the photo file exists, and that the home heading has `{name}` exactly once | T-19 |
| R-04 | accepted | `@media print` block: content visible, header static, navigation and decorations hidden | T-20 |
| R-05 | accepted | the generator `tools/build-docs.mjs` was written and the script kept | file exists; `npm run docs` |
| R-06 | accepted | merged with R-03: `contentProblems` rejects a heading without or with repeated `{name}` | T-19 |
| R-07 | accepted | the selector now includes `.chooser-card` | T-21 |
| R-08 | accepted | the preview server redirects `/kk` to `/kk/` with 301, like Apache | T-18 |
| R-09 | accepted (this is C-2) | the BOM is matched by the explicit class `/^\p{Cf}/u` with a comment | T-19 reads BOM-safe |
| R-10 | partly applied | T-05 extended to the home page `.read-in` links. The client script was **not** split into unit-tested modules (time and no bundler); its behaviour is covered by the real-browser checks BC-01 to BC-06 in Edge and Chrome instead | T-05, BC-02..BC-06 |

The fixes were made at 20:09-20:13 UTC (visible message of the assistant, 20:09:21: "Fixing the remaining review findings now (release gate, print CSS, placeholders, language memory, BOM)"; 20:10:01: "Now the print stylesheet fix and new regression tests"). Commit `4c71e22` "fix: address agentic code-review findings R-01..R-10".

## Problems with the review itself

* The reviewer and the author are the same model in the same session. It found real defects (R-01 and R-02 are reproducible with one `curl` command) but it cannot be independent: it did not question the architecture, only the code.
* R-10 asks for a better test structure; it was only partly followed (see table). This is a conscious limitation, listed in chapter 6.
* No finding was a false positive. That is a small sample, not proof that the review is complete.

## Evaluation

* Good: all ten defects existed while the 17 original tests were green, and two (path traversal, crash on a malformed URL) were security-relevant even though the server is only a development tool.
* The review produced the largest quality gain per minute of the whole session; each fix received a regression test before it was considered closed.
* Weak: an AI reviewing AI-written code shares blind spots. This is the reason the project also has a real-browser check, a manual test list, and a peer test (chapter 6.7) that has to be done by a human.
