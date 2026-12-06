# E-06 - Debugging: the browser blocks the only inline script (assistant's own tool calls, 19:51 UTC)

**Prompt author:** not the student. The "prompt" is a request to the built-in browser to list console errors; the "response"
is the browser's answer. **Tool/model:** Claude Code, Claude Sonnet 5.5, built-in browser pane (Edge-based).

## Prompt (tool call, 19:51:06 UTC, complete)

```json
{ "tool": "read_console_messages", "tabId": "tab-2", "onlyErrors": true }
```

Context: the home page `http://localhost:4173/en/index.html` had just been opened for the first time in a real browser.
The assistant opened it, took a screenshot and then asked the console for errors.

## Response (complete)

```
[error] Executing inline script violates the following Content Security Policy directive 'script-src 'self'
'sha256-Du+OJKJSbdUgz5nrHeWWINvez6XKDDU/tyj/5c2uvwo=''. Either the 'unsafe-inline' keyword, a hash
('sha256-601zzIYTpwfvdqkIZ/wZ0RhxGmVPfBAAxBs042TpLXY='), or a nonce ('nonce-...') is required to enable inline execution.
The action has been blocked. (from an earlier page load)
```

## Diagnosis and fix

* The message contains the two hashes: the one in the policy (`Du+OJ...`) and the one the browser computed for the script it
  found (`601zz...`). They differ, so the script text in the HTML is not the text that was hashed at build time.
* Next check (19:51:14): the same page was inspected with a script - `class="js"` present, the menu button `display: none`
  at 1024 px, the policy text in the `<meta>` tag as expected - which confirmed that the policy was right and the script was wrong.
* Root cause: the snippet (it sets the `js` class and restores the saved language) was inserted through the HTML-escaping
  template tag that protects all other text. The escaping turned the quotes in the snippet into `&#39;`, and the browser
  compares the hash with the real characters.
* Fix: the snippet is emitted with the explicit `raw()` wrapper that is used only for trusted constant strings; the hash is
  computed from the same constant.

## Result / regression protection

* Logged as defect **DEF-01** and counted as correction **C-1** in the overview.
* Test **T-10** now checks that the policy hash equals the SHA-256 of the exact snippet in the generated page, and that there
  is exactly one inline script. The real-browser checks BC-01 and BC-06 fail when the console shows any error, in Edge and in Chrome.

## Evaluation

* Good: the browser's own error message made the cause obvious in one step; this is the reason the work includes a real browser
  run and not only unit tests.
* Weak: the hash and the escaping were both the assistant's design. The security feature (CSP hash) was correct in theory and
  still broke the page in practice until it was run. AI-generated security code needs a negative test and a real run.
