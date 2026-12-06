# 8. Deployment, launch evidence and reflection (Task 8)

## 8.1 Status at the time of writing

{{status}}

The site was uploaded to InfinityFree on **{{meta:launch}}** and is open over HTTPS at <{{meta:siteUrl}}> ({{meta:launchResult}}).
The student created the InfinityFree account and the free subdomain in an ordinary browser (the host's registration page is protected by a Cloudflare CAPTCHA, which the assistant can neither pass nor must try to pass, exchange E-11) and typed the FTP password into the hidden prompt of the upload script. The assistant never saw, asked for or stored that password. The assistant built the release, ran the upload script in the student's Terminal panel and then checked the live site in real browsers.

## 8.2 Why InfinityFree and what that means for the design

InfinityFree gives free PHP/static hosting with a free subdomain and FTP. The site is therefore a **purely static** folder (HTML, CSS, one script, images):
nothing to install, no database, no server code. The Apache file `.htaccess` is conservative (headers, error page, UTF-8) and carries a comment
telling the owner to delete it if the host answers HTTP 500; the Content-Security-Policy is also inside every page as a `<meta>` tag, so the protection does not depend on it.
On the live site the host accepted the file and all five security headers arrive (checked in a real browser, D-01). The contact form creates a mail draft in the visitor's mail program instead of sending mail from the server, which a free host would restrict.

### Repository and hosting: what GitHub is used for

On 2026-12-07 the student asked to "launch through GitHub". The assignment separates the two roles: the **repository** may be on GitHub (or on a vibe-coding platform) and is submitted as `02_Source`; the **website** must be published on **InfinityFree** with a free InfinityFree subdomain over HTTPS (task 8: "Use InfinityFree hosting and a free InfinityFree subdomain"). The assistant therefore published the source code on GitHub and does **not** use GitHub Pages for the submitted address; the public URL in `04_Demo.txt` is the InfinityFree one. The reasoning is recorded in exchange E-09.

The repository is public: <https://github.com/uudx/personal-site> (default branch `main`, uploaded on 2026-12-07 at 02:51 local time, exchange E-10). The local commit hash and the hash of `main` on GitHub were compared with `git ls-remote` and are identical. The repository link on the cover page and in `04_Demo.txt` is read by `tools/build-docs.mjs` from the `origin` remote, so it cannot be mistyped. The author field of every commit is the student's public e-mail address, the same one the Contact page shows after a click.

### What the host really does (observed on 2026-12-07, exchange E-11)

| Observation | How it was found | What follows from it |
|---|---|---|
| A plain HTTP client (curl, Node) gets a small "browser check" page with status 200 instead of the site; a real browser runs its script and then receives the site | `curl`, and `check-deployed` without `--browser` | the automated checks run **inside a real headless Edge** (`--browser`); nothing is solved or forged by the tools |
| HTTPS works with the host's wildcard certificate for `*.site.je` (ZeroSSL, valid until 2027-02-02) | TLS handshake in D-01 | nothing to do; the certificate belongs to the host and is renewed by it |
| `http://` is served as well and `.htaccess` has no redirect rule; a real browser that opens `http://` ends on `https://` (the page script `data-https-upgrade` or the browser's own upgrade) | D-01 last check, test in the browser pane | the optional redirect rule stays commented out: no official rule for this host was found, and forum posts report rules of this kind that failed or ended in errors ([thread 1](https://forum.infinityfree.com/t/fix-https-support-infinityfree-net-https-how-to-force-all-traffic-to-https/41758), [thread 2](https://forum.infinityfree.com/t/ssl/117304); the threads were found by a web search and summarised, not studied in full). A wrong rule could take the whole site down, and it could not be tested safely. The submitted address is the `https://` one |
| CSP, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy` and `Permissions-Policy` from `.htaccess` arrive; unknown URLs give the custom 404 page with status 404; `robots.txt` and `sitemap.xml` are served | in-page `fetch()` of the live site, D-01 | none |
| Pages and images carry `Cache-Control: max-age=2592000` (30 days), set by the host (`.htaccess` has no cache rule) | response headers, D-01 warning | after a later edit a visitor who saw the old page may need Ctrl+F5 |
| **The host re-encoded the uploaded JPEG.** `portrait.jpg` is 42,636 bytes on the server instead of 30,574 and contains the comment `CREATOR: gd-jpeg v1.0 (using IJG JPEG v62), quality = 90`; the pixel size is the same (480 x 600) and there is still no EXIF block. The other 32 files are byte-identical | SHA-256 comparison of every file of `dist/` with the live file (`--compare dist`), then a look at the JPEG segments | harmless for the page, reported openly as defect DEF-14; the ETag size and the Last-Modified time (22:15:54 UTC, the moment of the upload) suggest that the stored file itself was replaced, not a copy made per request (an inference: no host documentation was found) |
| The host's default files `index2.html` and "files for your website should be uploaded here!" are still in `htdocs` | FTP listing printed by the upload script | harmless (`index.html` takes precedence); they can be deleted in the file manager |

## 8.3 Deployment checklist

| # | Step | Notes | State |
|---|---|---|---|
| 1 | The facts and the contact mailbox are filled in (E-09). Still to do: proofread the Kazakh and Russian text and check every statement | `node build.mjs` prints how many placeholders remain (none) | facts done 2026-12-07; **proofreading is the student's** |
| 2 | Create an InfinityFree account (free plan) and a free subdomain | own e-mail, own password; **do not buy** a domain or a premium plan; do not write the password anywhere in the package | done by the student in an ordinary browser; reported to the assistant at 03:05 local time on 2026-12-07; nothing was bought |
| 3 | Look at the SSL/HTTPS situation of the subdomain | free subdomains on `site.je` are covered by the host's wildcard certificate | verified by D-01: trusted certificate, valid until 2027-02-02 |
| 4 | Put the address in `site.config.json` as `siteUrl` (`https://...`) | the release build refuses anything that is not https | done: `https://nurzhanamambay.site.je` |
| 5 | `node build.mjs --release` | must finish with no problems; the release gate is test T-19 | done, 34 files |
| 6 | Upload the **contents** of `dist/` into `htdocs/` with FTP: `powershell -ExecutionPolicy Bypass -File tools/upload-infinityfree.ps1 -User if0_XXXXXXXX` (the password is typed at a hidden prompt, never stored) or FileZilla | the script refuses a build without a public address, uploads `.htaccess` last and lists the server folder at the end; before the real run it was tested against a local mock FTP server (33 files byte-identical, wrong password and re-upload checked) | done 2026-12-07 03:16 (UTC+5): 34 of 34 files, every transfer FTP 226 |
| 7 | Open `https://<address>/` in a normal browser | InfinityFree shows a short "browser check" page once; that is the host's anti-bot cookie, it is not part of the site | done: opens in the browser pane and in headless Edge |
| 8 | Optional: enable the HTTPS redirect in `.htaccess` (commented block) only after step 7 works over https | a wrong redirect rule can cause a loop | **not enabled** on purpose (see 8.2); the page script upgrades `http://` for browsers |
| 9 | Run the checks below and keep the output as launch evidence | | done (8.5), except the real phone (D-03) |
| 10 | Create the release tag `v1.0.0`, regenerate the package (`node tools/build-docs.mjs`), send the e-mail | exact subject and address are in chapter 0 | **the student's** (tag, e-mail) |

## 8.4 Commands that produce the launch evidence

```powershell
node tools/check-deployed.mjs https://YOUR-ADDRESS --browser --compare dist --out docs/evidence/launch/deployed-check.md
node tools/browser-check.mjs  https://YOUR-ADDRESS --out docs/evidence/launch/browser-check.md
node tools/screenshots.mjs    https://YOUR-ADDRESS docs/evidence/launch
```

* `check-deployed` tests HTTPS and the TLS certificate, all 21 pages, UTF-8, `lang`, titles, absence of `TODO`, mixed content, links and assets, the 404 page, response headers, `robots.txt`, and what a real browser does with the `http://` address.
  With `--browser` every request is made by `fetch()` from a page of the site inside a real headless Edge or Chrome, which passes the host's browser check by itself; without it a plain HTTP client is challenged and the tool says so.
  With `--compare dist` it also compares the SHA-256 of every file of the build folder with the file on the server: code and text must match exactly, a JPEG with the same pixel size but other bytes is reported as a warning (this is what the host did to the portrait, DEF-14).
* `browser-check` repeats the real-browser checks (105 page/width/language combinations, menu, language switching, skip link, form, colour schemes) against the public address.
* `screenshots` records desktop, tablet and phone views in the three languages.
* Open the public address on a **real phone** and record result D-03 in `docs/evidence/manual-tests.json`.

## 8.5 Launch evidence

| Evidence | File | Result |
|---|---|---|
| Deployed-site check (Edge 158, `--browser --compare dist`) | `docs/evidence/launch/deployed-check.md` | {{result:D-01}} |
| Real-browser check on the public URL (Edge 158) | `docs/evidence/launch/browser-check.md` | {{result:D-02}} (BC-01 {{result:BC-01@launch}}, BC-03 {{result:BC-03@launch}}) |
| Phone test | needs a real phone; the screenshots below are emulated widths | {{result:D-03}} |
| Upload record | `docs/evidence/launch/deployment.json` | {{meta:launch}}: {{meta:launchResult}} |
| Public URL | `04_Demo.txt` | {{meta:siteUrl}} |
| Release tag and commit | `git tag`, `04_Demo.txt` | {{meta:tag}} / `{{meta:commitShort}}` |

Screenshots of the live site (captured from the public URL by `tools/screenshots.mjs`; all 16 are in `docs/evidence/launch/`):

![Live site, English home page, 1280 px wide, light scheme (the portrait is the copy re-encoded by the host)](evidence/launch/desktop-light-en-index.png)

![Live site, Kazakh home page, 375 px wide (emulated phone), light scheme](evidence/launch/mobile-light-kk-index.png)

![Live site, Kazakh page with the menu open, 375 px wide (emulated phone)](evidence/launch/mobile-light-kk-menu-open.png)

Backup (Task 6): the repository (with `git archive` as `02_Source.zip`) is the backup of the source; `dist/` can always be rebuilt from it in a few seconds.
The second copy is the public GitHub repository <https://github.com/uudx/personal-site> (uploaded on 2026-12-07, E-10); a USB drive is a third, optional copy.

## 8.6 Reflection (draft for the student to read, correct and sign)

> This text was drafted by the assistant from what really happened in the project. The student must edit it into their own words and add the launch experience.
> The assignment expects 400-600 words. This draft has about 520 (without the launch addendum).

I started this project with one short message and an example of a friend's site. The example helped me see how big the work should be, but the assignment says that similar sites fail, so I did not use anything from it: no text, no layout, no colours. What I wanted was a site that is truly mine in three languages, and that meant I had to give the assistant my own facts.

The assistant built the whole structure in about an hour: a small generator in Node.js, one folder per language, tests and a real-browser check. At first I was surprised how complete it looked even though it knew almost nothing about me. That is the first lesson: an AI assistant will produce a convincing site from nothing, so the facts, the photo and the final decisions must come from me. The build refuses to publish while any placeholder is left, which protects me from putting invented sentences online under my name.

The second lesson is that fast code still needs to be run. The first version had a security rule that blocked the site's own script, because a quotation mark was escaped and the hash no longer matched. A unit test did not see it; the browser console did. After that I learned to trust a real browser more than my first impression. A later code review found ten more issues, among them a path traversal in the preview server and a print layout that hid content. They were small, but each one now has a test.

I also saw the limits of the tool. It suggested loading an accessibility library from the internet into the page, and the permission system blocked it. I think that was right: code from a third party should not run inside the page I am testing without my decision. We wrote our own checks instead, and I now know exactly what they cover and what they do not: no Firefox, no Safari, no screen-reader session yet.

What I would do differently: write down my facts and the structure of the content before asking for code, and ask another person to try the site on the first day, not on the last. The peer test and the screen-reader walkthrough are still tasks for humans, and I do not want to pretend that a program replaced them.

For the Kazakh and Russian texts I must be honest as well. The assistant wrote the first versions, but only I can judge whether they sound natural, so I proofread every sentence myself and corrected the ones that did not. [Keep this sentence only after you really have done it.]

Using AI changed my role. I wrote less code and more requirements, checks and decisions. I think this is a useful skill, but only if I can still explain every file. That is why I read the demo guide, opened the generator, changed a heading and rebuilt the site before the checkpoint. [Keep this sentence only after you really have done it.]

**Launch addendum (draft from the facts of 2026-12-07; edit it into your own words and add what you saw on your phone):** The site went online on 2026-12-07 at 03:16 (UTC+5) at https://nurzhanamambay.site.je. Creating the hosting account was the one step the assistant could not do for me: the registration page has a CAPTCHA for people, so I made the account in my own browser and typed the FTP password myself. The host answers a program with its own "browser check" page, so the automated checks run inside a real Edge browser, and there they passed: 160 browser assertions and 189 mechanical checks without a failure (three warnings, explained in 8.2). The most useful finding was not in my code: after the upload the host had re-encoded my portrait photo (30,574 bytes became 42,636), and only a byte-for-byte comparison of every file showed it. HTTPS works through the host's certificate, but the host does not redirect `http://` to `https://` on its own, and I decided not to switch on a redirect rule that I could not test safely. [Phone test: write what you saw on your own phone.] [One thing I would improve next: write your own idea.]
