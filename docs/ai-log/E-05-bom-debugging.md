# E-05 - Debugging: the build fails on a byte-order mark (assistant's own tool calls, 19:48-19:50 UTC)

**Prompt author:** not the student. The "prompt" is a command that the assistant itself ran; the "response" is what the
computer answered. Kind: debugging exchange inside the agentic run. **Tool/model:** Claude Code, Claude Sonnet 5.5.

## Prompt (the command, 19:48:26 UTC, complete)

```powershell
(Get-Content personal-site\site.config.json -Raw) -replace '"emailUser": ""', '"emailUser": "TODO.mailbox"' -replace '"emailDomain": ""', '"emailDomain": "example.com"' | Set-Content personal-site\site.config.json -Encoding utf8; Get-Content personal-site\site.config.json; Set-Location personal-site; node build.mjs; Get-ChildItem dist -Recurse -File | Measure-Object | Select-Object -ExpandProperty Count
```

Purpose: put a visible development placeholder into the contact settings and run the very first build.

## Response (the computer's answer, first line of the error)

```
Unexpected token '<U+FEFF>', "<U+FEFF>{
  "site"... is not valid JSON
```

(the first character is the invisible byte-order mark EF BB BF).

## Diagnosis and fix (assistant, 19:50 UTC)

The assistant's own visible message at that moment (19:50:30):

```
Конфиг получил невидимый BOM из-за PowerShell, и сборка на нём падает. Убираю BOM и делаю чтение JSON устойчивым к нему.
```

English: "The config got an invisible BOM because of PowerShell, and the build fails on it. I am removing the BOM and making JSON reading tolerant of it."

1. Measured instead of guessing: a script printed the first three bytes of every JSON file. Only `site.config.json` began with
   `EF BB BF`; the content files and `package.json` began with `7B 0A 20` (a normal `{`, newline, space).
   Cause: Windows PowerShell 5.1 `Set-Content -Encoding utf8` writes a BOM.
2. The BOM was removed from the file with a byte-level command (`BOM removed`, bytes now `7B 0A 20`).
3. `build.mjs` got a tolerant `readJson` (strip a leading BOM) so the same accident cannot break the build again.
4. The next build printed `Built 32 files into dist/` and `Note: 238 TODO placeholder(s) still in content`.

## What was used / what had to be corrected later

* Used: the diagnosis (byte check) and the tolerant reader. Logged as defect **DEF-06**.
* **Corrected afterwards (C-2):** the first version of the tolerant reader contained the invisible BOM character itself inside
  the regular expression. The code review (E-07, finding R-09) pointed out that an invisible character in the source is a
  trap for the next editor. It was replaced by the explicit Unicode class `/^\p{Cf}/u` with a comment. The first attempt to do
  that with an escape sequence was silently converted back to the literal character by the editing tool, which is why the
  property class is used.
* Rule added to `AGENTS.md`: write JSON on Windows with the editor tool or .NET `WriteAllText` with a UTF-8 encoding without BOM, never
  with Windows PowerShell 5.1 `Set-Content -Encoding utf8`.

## Evaluation

* Good: a real defect found on the first run and fixed in two minutes; the byte check removed guessing.
* Weak: the defect was created by the assistant's own habit of editing a file through the shell. The AI is fast, but it
  repeats platform pitfalls unless they are written down (`AGENTS.md`).
* Regression protection: test helper `tests/helpers.mjs` strips the same mark, and release test T-19 reads the real files.
