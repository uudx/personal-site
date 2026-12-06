# 5. Three-language and accessible experience (Task 5)

## 5.1 What is translated

All essential content exists in Kazakh, Russian and English: navigation labels, buttons, form labels and hints, validation messages and the success message, privacy statement, accessibility note, 404 page, chooser, page titles and meta descriptions (`<title>`, `description`, `og:title`, `og:description`), image alternative text, and the date label in the footer. The three content files have identical structure (`T-03`) and every interface string differs from English and contains Cyrillic (`T-03`); Russian strings contain no Kazakh-only letters and Kazakh text contains them.

Kazakh and Russian were written as natural interface text, not as word-for-word English: for example the English "Beyond class" is "Оқудан тыс" in Kazakh and "Вне учёбы" in Russian.

## 5.2 Terminology kept consistent across languages

| Concept | Kazakh | Russian | English |
|---|---|---|---|
| Home | Басты бет | Главная | Home |
| Education | Білім | Образование | Education |
| Learning (courses) | Оқу | Учёба | Learning |
| Beyond class | Оқудан тыс | Вне учёбы | Beyond class |
| Projects | Жобалар | Проекты | Projects |
| Plans | Жоспарлар | Планы | Plans |
| Contact | Байланыс | Контакты | Contact |
| Menu | Мәзір | Меню | Menu |
| Skip link | Негізгі мазмұнға өту | Перейти к основному содержимому | Skip to main content |

## 5.3 Never lost when switching

* The switch is in the header of every page (`KK | RU | EN`) and again on the home page as "Read this site in".
* It links to the **same page** in the other language (same file name); tests `T-05` (all 21 pages) and `BC-03` (42 real clicks in a browser, from every page to both other languages) verify the target and the resulting `<html lang>`.
* The current language is marked with `aria-current="true"`, each link has `lang` and `hreflang`, and its long name is available to screen readers.
* The 404 page shows all three languages at once, so a lost visitor can recover in any language.

## 5.4 Language declaration and encoding

Every page has `<html lang="kk|ru|en">`, `<meta charset="utf-8">` and the host is told `AddDefaultCharset UTF-8` in `.htaccess` (`T-04`). Kazakh-specific letters (Ә, Ғ, Қ, Ң, Ө, Ұ, Ү, Һ, І) are checked in the built files; the deployed-site tool (`D-01`) fetches every page and fails on a replacement character (U+FFFD) or on Kazakh pages without Kazakh letters. On the *deployed* site (2026-12-07) `D-01` fetched all 21 pages from inside a real browser and found valid UTF-8, the right `lang`, unique titles and intact Kazakh letters everywhere (0 failures).

## 5.5 Review of translations

Automated translation is not used for the final wording; the texts were written directly in each language by the AI assistant and checked for parity and for script (`T-03`). **The student must proofread the Kazakh and Russian texts before launch** (backlog `BL-10`). Until then the translations count as machine-written and unreviewed by a human.

## 5.6 Accessibility measures

| Area | Measure | Evidence |
|---|---|---|
| Structure | semantic landmarks (`header`, `nav` with labels, `main`, `footer`); one `h1`; no skipped heading level; lists for lists, `dl` for facts | `T-08` on all 21 pages |
| Keyboard | skip link is the first focusable element; all controls are native buttons and links; the mobile menu closes with Escape and returns focus; no positive `tabindex` | `T-08`, `BC-02`, `BC-04` |
| Focus | 3 px visible outline in an accent colour with at least 3:1 contrast on both backgrounds | `T-09` |
| Colour | design tokens checked for WCAG contrast in the light and the dark scheme; the colour scheme follows the visitor's preference | `T-09`; in-page audit `M-04`: 52 text elements in the light scheme, 0 failures (the one gradient-highlighted heading was checked by hand at 6.0:1) |
| Images | portrait has a descriptive, neutral alternative text in each language; decorative icons are `aria-hidden`; width and height are set to avoid layout shift | `T-08` |
| Forms | every field has a visible label; errors are linked by `aria-describedby`, announced by a polite live region, invalid fields get `aria-invalid`, and focus moves to the first error; the consent checkbox is 25.6 px | `T-08`, `T-14`, `BC-05` |
| Motion | animation only inside `prefers-reduced-motion: no-preference`; reveal-on-scroll never hides content above the fold and is skipped for reduced motion and for printing | `T-13`, `T-20` |
| Touch targets | every visible button and input is at least 24 x 24 px (WCAG 2.2 SC 2.5.8) | `BC-01` |
| Zoom and text size | rem units, fluid layout, no horizontal scroll from 320 px | `BC-01` |
| Language of parts | language links carry `lang` | `T-05` |

**Not covered yet**: a walkthrough with a real screen reader (`M-02`, backlog `BL-14`) and an external audit with axe or Lighthouse on the public URL. Loading an audit library from a CDN into the pages was deliberately not done, because the site's own policy forbids third-party code; the student can run Lighthouse from Chrome DevTools on the deployed page and attach the result.
