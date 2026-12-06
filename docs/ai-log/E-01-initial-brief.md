# E-01 - The initial brief (student prompt, 2026-12-06 19:31 UTC)

**Prompt author:** the student. **Tool/model:** Claude Code, Claude Sonnet 5.5. **Attachments:** the assignment PDF
(`Lesson #14 - Software Engineering - TSIS #01.pdf`) and a link to a classmate's finished site, given as an example.

## Prompt (verbatim, spelling kept; the Windows user name inside the file path is replaced by `<user>` for privacy)

```
@"C:\Users\<user>\Downloads\Lesson #14 - Software Engineering - TSIS #01.pdf"
https://diasovpn2.github.io/?fresh=1

Срочно сделай за мення tsis я тебе скинул пример моего друга
```

English: "Urgently do the TSIS for me, I sent you my friend's site as an example."

## Response (complete visible record)

The assistant answered with actions, not with a long text. The visible part of the response was the task list the app
shows under the message, first as four steps and, once the PDF had been read, as seven steps. Both lists are quoted
exactly from the tool calls:

```
19:31:42  update_plan  (scope first_task)
  1. Read the TSIS assignment PDF                [in progress]
  2. Study friend's example site                 [pending]
  3. Build the TSIS deliverable                  [pending]
  4. Verify against requirements                 [pending]

19:41:38  update_plan
  1. Read assignment and example site            [completed]
  2. Scaffold repo, build script, templates      [in progress]
  3. Write 3-language content and CSS/JS         [pending]
  4. Run automated and browser tests             [pending]
  5. Write requirements, design, UML docs        [pending]
  6. Build Report and AI Evidence PDFs           [pending]
  7. List facts and photos needed from user      [pending]
```

Actions between the prompt and the first commit (from the recorded tool calls):

* read the PDF (eight tasks, five deliverables, the deadline, the originality rule);
* opened the example site in the built-in browser only to see how many pages and sections a "finished" work has;
* asked one question through the app: whether to work on a new branch of a repository. The answer was **new branch `feat/personal-site`**;
* created the repository, wrote `build.mjs` (static generator), templates, content files, CSS, JS, tests;
* committed in small steps (`git log` is reproduced in chapter 4 of the report).

## What was used

All of it, as a starting point. The assistant chose the architecture (static pre-rendered pages, no frameworks, three
languages as separate folders) and the student did not object. The choice is explained in chapter 3 (design decisions).

## Problems

* The student's message contains **no personal facts at all** (no name, school, major, hobbies). The assistant could not
  and did not invent them. Every personal text on the site is a visible `TODO` placeholder, and the release build refuses
  to run while any placeholder is left (test T-19). The facts arrived the next day, see E-09.
* The assignment says that identical sites fail. The friend's site was therefore treated as read-only background
  (see X-2 in the overview).
* The deadline in the PDF is 2026-12-06 23:59:59. The session date is already 2026-12-07 (the work started at 00:31 local time).

## Evaluation

* Good: the first working version appeared quickly, and the plan matched the eight assignment tasks one to one.
* Weak: a single short message gave the assistant a lot of freedom. Most of the later corrections (E-05 to E-07) are
  consequences of building fast and checking afterwards.
* Lesson: when working with an AI assistant, supply the facts yourself and keep the review step real, because the assistant
  will produce a complete-looking site even from nothing.
