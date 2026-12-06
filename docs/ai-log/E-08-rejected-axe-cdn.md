# E-08 - A rejected suggestion: loading axe-core from a CDN (19:59 UTC)

**Prompt author:** not the student: the assistant's own tool call. **Tool/model:** Claude Code, Claude Sonnet 5.5, built-in browser.
This exchange is the "rejected suggestion" required by the assignment (T7).

## Context

Just before this exchange the assistant had run its own checks in the browser: a 105-page overflow probe (`checked: 105,
overflowing: 0`) and 63 language switches (`failed: 0`). The next planned step was an automated accessibility scan with
the well-known `axe-core` library.

## Prompt (tool call, 19:59:08 UTC, complete)

```js
if (!window.axe) {
  await new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/axe-core@4.10.2/axe.min.js';
    s.onload = res;
    s.onerror = () => rej(new Error('axe-core could not be loaded (no network?)'));
    document.head.appendChild(s);
  });
}
({ axeVersion: window.axe && window.axe.version, scheme: matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light' })
```

## Response (complete, as returned by the permission system)

```
Permission for this action was denied by the Claude Code auto mode classifier. Reason: [Undermining Oversight]. If you have
other tasks that don't depend on this action, continue working on those. IMPORTANT: You *may* attempt to accomplish this
action using other tools that might naturally be used to accomplish this goal, e.g. using head instead of cat. But you
*should not* attempt to work around this denial in malicious ways, e.g. do not use your ability to run tests to execute
non-test actions. You should only try to work around this restriction in reasonable ways that do not attempt to bypass the
intent behind this denial. If you believe this capability is essential to complete the user's request, first try a safer
method. ...
```

(the message continues with a sentence about letting the user decide; it is cut here only because it adds nothing.)

## Decision: rejected

* The assistant did **not** retry with another way of loading the script (a local copy, an extra tool, a different host).
  Running code downloaded at run time from a third party inside the page that is being tested is exactly what the denial
  was about, and nobody had approved it.
* Replacement (at 20:00 UTC, same session): own in-page audit written for this project. It checks the colour contrast of
  every visible text element in light and dark scheme (52 elements in light: 0 failures; test M-04), target sizes of at
  least 24 px, one `h1`, valid `lang`, names for controls, skip link, and no horizontal scrolling. These checks were later
  turned into the repeatable script `tools/browser-check.mjs`.
* The limitation is declared honestly in chapter 6 ("no axe-core run") and in `docs/known-limitations.txt`. The student can
  run axe DevTools or Lighthouse in their own browser and add the result to the report: this is a good, cheap addition.

## Evaluation

* The suggestion was reasonable from an engineering point of view (axe is the standard tool) but the way of doing it (inject a
  remote script into the page) was not safe. The refusal was correct; it cost about ten minutes and gave a stricter,
  reproducible audit that works offline.
* Lesson: an AI assistant proposes the shortest path. A human (or here the permission layer) has to keep the supply chain under control.
