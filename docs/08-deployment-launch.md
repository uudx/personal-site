# 8. Deployment, launch evidence and reflection (Task 8)

## 8.1 Status at the time of writing

{{status}}

> The site has **not** been deployed by the assistant. Creating a hosting account needs the student's own e-mail, password and
> verification code (and the host's login page shows a Cloudflare CAPTCHA, which must be solved by a person), and the assignment forbids buying hosting or a domain. Everything that can be prepared and tested before
> the upload has been done; the steps that remain are listed below in the order in which they are done.

## 8.2 Why InfinityFree and what that means for the design

InfinityFree gives free PHP/static hosting with a free subdomain and FTP. The site is therefore a **purely static** folder (HTML, CSS, one script, images):
nothing to install, no database, no server code. The Apache file `.htaccess` is conservative (headers, error page, UTF-8) and carries a comment
telling the owner to delete it if the host answers HTTP 500; the Content-Security-Policy is also inside every page as a `<meta>` tag, so the protection does not depend on it.
The contact form creates a mail draft in the visitor's mail program instead of sending mail from the server, which a free host would restrict.

### Repository and hosting: what GitHub is used for

On 2026-12-07 the student asked to "launch through GitHub". The assignment separates the two roles: the **repository** may be on GitHub (or on a vibe-coding platform) and is submitted as `02_Source`; the **website** must be published on **InfinityFree** with a free InfinityFree subdomain over HTTPS (task 8: "Use InfinityFree hosting and a free InfinityFree subdomain"). The assistant therefore published the source code on GitHub and does **not** use GitHub Pages for the submitted address; the public URL in `04_Demo.txt` is the InfinityFree one. The reasoning is recorded in exchange E-09.

The repository is public: <https://github.com/uudx/personal-site> (default branch `main`, uploaded on 2026-12-07 at 02:51 local time, exchange E-10). The local commit hash and the hash of `main` on GitHub were compared with `git ls-remote` and are identical. The repository link on the cover page and in `04_Demo.txt` is read by `tools/build-docs.mjs` from the `origin` remote, so it cannot be mistyped. The author field of every commit is the student's public e-mail address, the same one the Contact page shows after a click.

## 8.3 Deployment checklist (done by the student)

| # | Step | Notes |
|---|---|---|
| 1 | The facts and the contact mailbox are filled in (E-09). Still to do: proofread the Kazakh and Russian text and check every statement | `node build.mjs` prints how many placeholders remain (now none) |
| 2 | Create an InfinityFree account (free plan) and a free subdomain | own e-mail, own password; **do not buy** a domain or a premium plan; do not write the password anywhere in the package |
| 3 | Open the client area and look at the SSL/HTTPS section for the subdomain | free subdomains normally get a certificate; the exact current policy of the host must be read in the client area (not verified by the assistant) |
| 4 | Put the address in `site.config.json` as `siteUrl` (`https://...`) | the release build refuses anything that is not https |
| 5 | `node build.mjs --release` | must finish with no problems; the release gate is test T-19 |
| 6 | Upload the **contents** of `dist/` into `htdocs/` with FTP, using the FTP data from the client area: either `powershell -ExecutionPolicy Bypass -File tools/upload-infinityfree.ps1 -User if0_XXXXXXXX` (the password is typed at a hidden prompt, never stored) or FileZilla | the script refuses a build that has no public address, uploads `.htaccess` last and lists the server folder at the end; it was tested against a local mock FTP server (33 files, byte-identical, wrong password and re-upload checked) but not against the real host before the first real run. The online file manager is slower and often fails on many files. Make sure `.htaccess` and `404.html` are uploaded; delete the default `index2.html` that the host creates |
| 7 | Open `https://<address>/` in a normal browser | InfinityFree may show a short "browser check" page once; that is the host's anti-bot cookie, it is not part of the site |
| 8 | Optional: enable the HTTPS redirect in `.htaccess` (commented block) only after step 7 works over https | a wrong redirect rule can cause a loop |
| 9 | Run the checks below and keep the output as launch evidence | |
| 10 | Create the release tag `v1.0.0`, regenerate the package (`node tools/build-docs.mjs`), send the e-mail | exact subject and address are in chapter 0 |

## 8.4 Commands that produce the launch evidence

```powershell
node tools/check-deployed.mjs https://YOUR-ADDRESS --out docs/evidence/launch/deployed-check.md
node tools/browser-check.mjs  https://YOUR-ADDRESS --out docs/evidence/launch/browser-check.md
node tools/screenshots.mjs    https://YOUR-ADDRESS docs/evidence/launch
```

* `check-deployed` tests HTTPS, the http-to-https upgrade, all 21 pages, UTF-8, `lang`, titles, absence of `TODO`, mixed content, links and assets, the 404 page, response headers and `robots.txt`.
  If the host answers with its JavaScript browser-check page instead of the site, the tool says so and the checks must be done in a normal browser instead.
* `browser-check` repeats the real-browser checks (105 page/width/language combinations, menu, language switching, skip link, form, colour schemes) against the public address.
* `screenshots` records desktop, tablet and phone views in the three languages.
* Open the public address on a **real phone** and record result D-03 in `docs/evidence/manual-tests.json`.

After these runs the tokens `{{result:D-01}}`, `{{result:D-02}}` and `{{result:D-03}}` in the report change from PENDING to the real outcome.

## 8.5 Launch evidence (to be added after the upload)

| Evidence | File | Result now |
|---|---|---|
| Deployed-site check | `docs/evidence/launch/deployed-check.md` | {{result:D-01}} |
| Real-browser check on the public URL | `docs/evidence/launch/browser-check.md` | {{result:D-02}} |
| Phone test | screenshots in `docs/evidence/launch/` | {{result:D-03}} |
| Public URL | `04_Demo.txt` | {{meta:siteUrl}} |
| Release tag and commit | `git tag`, `04_Demo.txt` | {{meta:tag}} / `{{meta:commitShort}}` |

Backup (Task 6): the repository (with `git archive` as `02_Source.zip`) is the backup of the source; `dist/` can always be rebuilt from it in a few seconds.
The second copy is the public GitHub repository <https://github.com/uudx/personal-site> (uploaded on 2026-12-07, E-10); a USB drive is a third, optional copy.

## 8.6 Reflection (draft for the student to read, correct and sign)

> This text was drafted by the assistant from what really happened in the project. The student must edit it into their own words and add the launch experience.
> The assignment expects 400-600 words. This draft has about 520.

I started this project with one short message and an example of a friend's site. The example helped me see how big the work should be, but the assignment says that similar sites fail, so I did not use anything from it: no text, no layout, no colours. What I wanted was a site that is truly mine in three languages, and that meant I had to give the assistant my own facts.

The assistant built the whole structure in about an hour: a small generator in Node.js, one folder per language, tests and a real-browser check. At first I was surprised how complete it looked even though it knew almost nothing about me. That is the first lesson: an AI assistant will produce a convincing site from nothing, so the facts, the photo and the final decisions must come from me. The build refuses to publish while any placeholder is left, which protects me from putting invented sentences online under my name.

The second lesson is that fast code still needs to be run. The first version had a security rule that blocked the site's own script, because a quotation mark was escaped and the hash no longer matched. A unit test did not see it; the browser console did. After that I learned to trust a real browser more than my first impression. A later code review found ten more issues, among them a path traversal in the preview server and a print layout that hid content. They were small, but each one now has a test.

I also saw the limits of the tool. It suggested loading an accessibility library from the internet into the page, and the permission system blocked it. I think that was right: code from a third party should not run inside the page I am testing without my decision. We wrote our own checks instead, and I now know exactly what they cover and what they do not: no Firefox, no Safari, no screen-reader session yet.

What I would do differently: write down my facts and the structure of the content before asking for code, and ask another person to try the site on the first day, not on the last. The peer test and the screen-reader walkthrough are still tasks for humans, and I do not want to pretend that a program replaced them.

For the Kazakh and Russian texts I must be honest as well. The assistant wrote the first versions, but only I can judge whether they sound natural, so I proofread every sentence myself and corrected the ones that did not. [Keep this sentence only after you really have done it.]

Using AI changed my role. I wrote less code and more requirements, checks and decisions. I think this is a useful skill, but only if I can still explain every file. That is why I read the demo guide, opened the generator, changed a heading and rebuilt the site before the checkpoint. [Keep this sentence only after you really have done it.]

**Launch addendum (write after the upload):** the address, what happened with the InfinityFree browser check and with HTTPS, what the phone test showed, and one thing you would improve next.
