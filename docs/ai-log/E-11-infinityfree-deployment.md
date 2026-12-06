# E-11 - "Давай InfinityFree": a CAPTCHA the assistant must not pass, the FTP upload and the checks of the live site (student answers, 2026-12-06 21:58 to 22:16 UTC = 02:58 to 03:16 on 2026-12-07 local time)

**Prompt author:** the student. Two messages were typed ("каПТЧу не могу пройти", sent while the assistant was working, and the message with the address),
three were suggested answers that the student clicked ("Давай InfinityFree", "Аккаунт создан", "Пароль введён"). **Tool/model:** Claude Code, Claude Sonnet 5.5, with its
built-in browser pane, the shell and the Terminal panel of the app. **Attachments:** none.

## Context

After E-10 the code was on GitHub, but task 8 requires the **website** on InfinityFree with a free InfinityFree subdomain over HTTPS. The assistant ended its
previous turn with the question "Идём дальше с InfinityFree?" and two answer buttons ("Давай InfinityFree" / "Позже"). It also said that the deadline
(2026-12-06 23:59) had already passed. Everything below happened in about 18 minutes of wall-clock time; times are UTC unless a "local" time (UTC+5) is given.

## Prompts (verbatim, spelling kept)

```
Давай InfinityFree                      21:58 UTC  suggested answer, clicked
каПТЧу не могу пройти                   22:03 UTC  typed while the assistant was working
Аккаунт создан                          22:05 UTC  suggested answer, clicked
адрес: nurzhanamambay.site.je логин: [if0_XXXXXXXX](https://dash.infinityfree.com/accounts/if0_XXXXXXXX)       22:07 UTC  typed
Пароль введён                           22:16 UTC  suggested answer, clicked
```

English: "Let's do InfinityFree." / "I can't get past the CAPTCHA." / "Account created." / "address: nurzhanamambay.site.je, login: if0_..." / "Password entered."
The only change to the quotations is that the hosting **account number** in the fourth line is replaced by `if0_XXXXXXXX`: it is an account identifier and not needed by the reader. The address is public and unchanged.

## Response (record of what the assistant did, from the transcript)

```
21:58  browser   app.infinityfree.com -> www.infinityfree.com -> dash.infinityfree.com   (registration page of the host)
21:59  browser   forum.infinityfree.com "How to upload files with FTP"                    (read as text: FTP host ftpupload.net, folder htdocs)
        ...      the registration form shows a Cloudflare check; in the app's browser pane it answers "Сбой проверки" (verification failed)
        write    tools/upload-infinityfree.ps1 (FTP upload with a hidden password prompt), tested against a local mock FTP server
22:04  git       commit 19c8ad0 "FTP upload script for InfinityFree with a hidden password prompt" (03:04 local), pushed to GitHub
22:05  message   explains the CAPTCHA wall (quoted below) and what the student has to do in an ordinary browser
22:06  message   asks for exactly two values: the address and the FTP login; "FTP-пароль мне не присылай, ты введёшь его сам в скрытое поле."
22:08  edit      site.config.json: siteUrl = https://nurzhanamambay.site.je
22:09  build     node build.mjs --release  ->  34 files; node --test tests/  ->  2 of 26 fail (T-04, T-10)  (see Problems, DEF-13)
22:14  git       commit 9ae9f38 (03:14 local): tests made address-aware, new test T-23; 27 of 27 pass; pushed, commit hash equal on GitHub
22:15  terminal  powershell -ExecutionPolicy Bypass -File .\tools\upload-infinityfree.ps1 -User if0_XXXXXXXX     (new tab "InfinityFree upload", approved by the student)
                 the script prints "34 files, 275 KB ... target: ftp://ftpupload.net:21/htdocs" and waits at "FTP password ... (typing is hidden)"
22:15  student   types the password into the hidden prompt (the terminal shows only asterisks; the assistant cannot see it and never asked for it)
22:15:50-22:16:10  the 34 files are written on the server (Last-Modified headers of the live files)
22:16  terminal  "Done: 34 of 34 files uploaded." Every file answered FTP 226; the folder listing also shows the host's default files
22:17  browser   https://nurzhanamambay.site.je/ opens in the browser pane, the root chooser leads to /ru/index.html
22:19  tool      node tools/browser-check.mjs https://nurzhanamambay.site.je   (Edge 158, 109 s)  ->  160 of 160 assertions pass
22:2x  tool      node tools/check-deployed.mjs ... --browser --compare dist   ->  first run FAIL 1 (see Problems, DEF-14), final run PASS 189 / WARN 3 / FAIL 0
22:3x  tool      node tools/screenshots.mjs https://nurzhanamambay.site.je docs/evidence/launch   ->  16 screenshots of the live site
```

The assistant's explanation of the CAPTCHA (first lines, 22:05 UTC, in Russian as sent):

```
Капчу Cloudflare в панели приложения не пройти: эта вкладка управляется автоматикой, поэтому проверка пишет «Сбой проверки». Я эту проверку не обхожу,
и тебе в этой вкладке тоже не получится. Регистрацию и создание хостинга нужно сделать в обычном Chrome или Edge, вне приложения.
```

Evidence of the live site (all from the public address, nothing from the local build):

* TLS certificate: subject `site.je`, names `site.je` and `*.site.je`, issued by ZeroSSL ECC DV SSL CA 2, valid until 2027-02-02 (read from the handshake, Node accepted it without an exception).
* Headers read in the browser: `Content-Security-Policy` with the same hash as the `<meta>` tag, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`; an unknown URL answers 404 with the custom 404 page; `robots.txt` and `sitemap.xml` answer 200.
* `browser-check`: BC-01 105/105, BC-02 3/3, BC-03 42/42, BC-04 2/2, BC-05 6/6, BC-06 2/2 (`docs/evidence/launch/browser-check.md`).
* `check-deployed`: HTTPS and certificate, 21 pages, 25 internal links and assets, UTF-8, `lang`, titles, no `TODO`, 404, headers; 32 of 33 files byte-identical to `dist/` (`docs/evidence/launch/deployed-check.md`).
* Two web searches by the assistant (the redirect rules for this host, and a JPEG that changes after the upload) found no official InfinityFree documentation for either; the results are
  community posts and are reported as such in chapter 8.

## What was used

All of it. The student's two sentences were complete instructions: the address went into `siteUrl`, the login went into the upload command. The password never reached the assistant: the
upload script reads it with `Read-Host -AsSecureString`, keeps it in memory for the FTP connection only and does not write or print it. The student also chose the subdomain name and did the registration, which
the assistant could not do (a CAPTCHA is a check for people, and nothing was done to get around it).

## Problems

* **The CAPTCHA.** The host's registration page uses a Cloudflare check that fails in a browser that is controlled by automation. The assistant did not look for a way around it. It said so, prepared the upload
  script and the release in the waiting time, and the student created the account in an ordinary browser (22:03 to 22:05 UTC).
* **Two tests failed as soon as the real address was set** (T-04: four `hreflang` alternates instead of three; T-10: the canonical link counted as a "third-party resource"). The pages were right and the tests had only ever been run with an
  empty address. Fixed with stricter tests plus a new test T-23 for the "no address yet" build; a negative control proved that they can still fail (defect DEF-13).
* **`curl` could not read the site** at the first try (`curl: (56) schannel: server closed abruptly` and `curl: (52) Empty reply from server`). With a browser User-Agent the answer was HTTP 200, but it was the host's "browser check"
  page and not the site. So the failure was the host's anti-bot layer and not a broken HTTPS setup; it was confirmed in a real browser. Because of this, `check-deployed` got a `--browser` mode that makes the same
  requests from inside a real headless Edge, which passes the host's check by itself like any visitor (nothing is solved or forged).
* **The byte comparison found a real difference** (defect DEF-14). The first run of the new `--compare dist` check printed:
  `FAIL all 33 files of dist/ are on the server byte for byte ... - 32 identical; different or missing: assets/img/portrait.jpg (status 200)`. The portrait on the server is 42,636 bytes instead of 30,574 and
  contains the comment `CREATOR: gd-jpeg v1.0 (using IJG JPEG v62), quality = 90`: the host re-encoded the uploaded JPEG (same 480 x 600 pixels, no EXIF). The tool was then changed so that an image with the
  same pixel size and other bytes is a **warning with both sizes**, while a changed code or text file or an image with another size is still a failure; both cases were proved with negative controls. The first FAIL is kept here on purpose.
* **A sentence in the tool overstated what is known.** The check "opening `http://` ends on `https://`" first said "the server sends no redirect". Only the repository's `.htaccess` is known to have no redirect rule, and the browser may upgrade by itself;
  the wording was corrected before the final run and now says exactly that.
* **No server-side redirect was enabled.** No official rule for this host exists and forum posts describe rules that failed; a wrong rule could take the whole site down and it could not be tested safely. A real browser that opens `http://` still ends on `https://`.
* **Counting correction.** An earlier summary of this conversation called "Давай InfinityFree" a typed message. The transcript shows that the assistant had offered it as an answer button, so it is counted as a click.

## Evaluation

* Good: the steps that belong to a person (CAPTCHA, account, password) stayed with the student, and the assistant used the waiting time for everything else, so that the upload took about 20 seconds once the password was typed.
  The checks were designed so that they can fail, and the comparison of every file found a difference that 188 other checks could not see (the page looked perfect).
* Weak: the assumption "the file on the server is the file that was sent" was made silently and was only tested because the comparison tool was written; the tests had the same kind of hidden assumption about an empty address (DEF-13). Both
  were found by running real checks against the real situation, not by reading the code.
* Lesson: "it opens" is not evidence. The useful evidence on the day of the launch was (1) a real browser on the public address, (2) a byte comparison with the build, and (3) the honest description of what the host does to the files, including the
  places where the assistant could only infer and not prove (why the JPEG changed, who upgrades `http://`).
