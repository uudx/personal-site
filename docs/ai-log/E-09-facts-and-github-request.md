# E-09 - The personal facts and "let's launch through GitHub" (student prompt, 2026-12-06 21:20 UTC = 02:20 on 2026-12-07 local time)

**Prompt author:** the student. **Tool/model:** Claude Code, Claude Sonnet 5.5. **Attachments:** none.

## How this exchange came about

* 20:48 UTC - the assistant's hand-off message listed what was still missing (the personal facts) and asked, with two answer buttons:
  "Пришлёшь свои факты, чтобы я заполнил сайт?" ("Will you send your facts so that I can fill in the site?").
* 20:50 UTC - the student clicked the button "Пришлю факты" ("I will send the facts"). This is a click on a suggested answer, not a typed message.
* 20:51 UTC - the assistant answered with a numbered form (1 about me, 2 studies, 3 subjects, 4 beyond studies, 5 projects, 6 plans,
  7 contacts, 8 photo). It asked not to send a phone number, an ID number, a home address or a date of birth, and it said that the
  InfinityFree account must be created by the student personally (passwords and confirmation codes are never given to the assistant).
* 21:20 UTC - the student answered the form in one typed message (below).

## Prompt (verbatim, spelling kept)

The e-mail address is replaced by a marker, because this file is published together with the source code; it is the address that the
Contact page of the site shows after a click.

```
1. О себе
   студент KBTU, интересуюсь веб-разработкой и мобильной разработкой(flutter, kotlin)(напиши нормально и красиво)
   2–3 предложения о себе и о том, к чему стремишься:
Я стремлюсь ворваться в мир програмирования и стать влиятельным человеком в этой сфере

2. Учёба
   KBTU: ВТиПО(погугли как переводится), курс 3, 3 год обучения, Алматы
   2–3 предложения об учёбе + 2 пункта:
Узнаю много всего полезного, завожу много друзей, активно учавствую в различных эвентах
   Школа (если хочешь её показывать): BINOM Қаныш Сатпаев, Астана,  годы: с 9 по 11 класса, Учился я там прилежно, много друзей было, любил играть волейбол, много интересных истории

3. Предметы (3 штуки, лучше разных: программирование, системы/сети, инженерия)
   название, семестр, что делал
Web программмирование, 4 семестр, научился создавать сайты, препод сильно заинтересовал меня
Философия, 5 семестр, изучал разные работы философов и мне было реально интересно
Алгоритмизация, 3 семестр, было интересно изучить разные типы алгоритмов , как они работают

4. Помимо учёбы
   3 увлечения: название люблю играть волейбол (5 лет занимался), играю в видеоигры под названием дота 2, также читаю книги
   до 2 достижений: Выиграл музыкальный конкурс по домбре(в 9 классе), выигрывал математические олимпиады(9-11 класс)
   до 2 активностей/клубов: Учавствовал в оркестр, играл на домбре и на басе(1-2 курс)

5. Проекты (до 3)
   Flutter приложение, 2 курс, это был заказ и я удачно выполнил(к сожалению ссылки нету)
Разрабатывал компьютерные игры на unity когда был школьником(7-11 класс)

6. Планы
   Хочу найти стажировку, работу по совей профессией и наконец то заняться реальными проектами. Сейчас активно ищу.
Заняться инвестированием

7. Контакты
   публичный email : [the public e-mail address of the student]
   GitHub : https://github.com/uudx

8. Фото
   на портрете только ты? да тоько я

пожалуйста напши все грамотно и красиво

и давай через гитхаб запустим
```

English: the student answers the form with short facts (a KBTU student interested in web and mobile development with Flutter and
Kotlin; third-year student of "ВТиПО" in Almaty - "google how it is translated"; three subjects; hobbies, two achievements, an orchestra;
a commissioned Flutter application and school games in Unity; plans; a public e-mail and a GitHub profile; the only person in the
portrait is the student). Then: "please write everything correctly and beautifully" and "let's launch it through GitHub".

## Response (complete visible record)

The visible part of the response was again the task list that the app shows under the message. Both versions are quoted exactly
from the tool calls:

```
21:22:30  update_plan  (scope continuation)
  1. Re-check assignment rules (hosting, content)   [in progress]
  2. Look up major and school names                 [pending]
  3. Fill kk/ru/en content with your facts          [pending]
  4. Rebuild, run tests and browser checks          [pending]
  5. Prepare GitHub Pages launch and push           [pending]
  6. Update docs, AI log, rebuild PDFs              [pending]
  7. Hand off with open items                       [pending]

21:32:32  update_plan  (scope continuation)
  1. Re-check assignment rules (hosting, content)   [completed]
  2. Look up major and school names                 [completed]
  3. Fill kk/ru/en content with your facts          [completed]
  4. Rebuild and run automated tests                [completed]
  5. Update docs, README, AI log (E-09)             [in progress]
  6. Commit, re-run browser checks, rebuild PDFs    [pending]
  7. Publish repository to GitHub                   [pending]
  8. Hand off with open items                       [pending]
```

The change in item 5 / 7 ("Prepare GitHub Pages launch" became "Publish repository to GitHub") is the result of step 1 below.

Actions between the prompt and the next commit (from the recorded tool calls):

1. **Re-read the assignment.** Task 8 says "Use InfinityFree hosting and a free InfinityFree subdomain" and "Do not buy any host or domain!";
   the rule for the repository (task 4) says "Repository can be in GitHub or in Vibe Coding platform". So GitHub can hold the
   **source code** (submission item 02), but it cannot replace InfinityFree as the **place where the site runs**. GitHub Pages was therefore
   not prepared; the repository is published on GitHub and the website goes to InfinityFree, which only the student can set up.
2. **Looked up the names.** The programme is listed on the KBTU website as "Computer System and Software (CSS)" (code 6B06102, Kazakh
   name «Есептеу техникасы және бағдарламалық қамтамасыз ету»); the school appears in public listings as "BINOM SCHOOL named after Kanysh
   Satpayev" in Astana (the spelling differs between sources).
3. **Read the public data of the student's GitHub profile** (the public list of repositories of `uudx`), only to confirm that the link
   works and to see what is public. No repository was added as a project, because the student did not list any: the student's own
   projects are a commissioned Flutter application (no link) and school games.
4. **Replaced the end of the three content files** (from the `"profile"` key to the end of each file) with the student's facts in
   Kazakh, Russian and English, with a small script that checks the result (valid JSON, same structure in all languages, no `TODO:`).
5. **Put the e-mail and the GitHub link into `site.config.json`.**
6. **Built the site and ran the 26 tests** (all passed). The release build now refuses only for the empty `siteUrl`, which is correct until the
   InfinityFree address exists.
7. **Looked at full-page screenshots** of every page in the three languages and found two defects that placeholders had hidden:
   the achievement label wrapped onto two lines (DEF-10) and the university was written "КБТУ" in the footer but "KBTU" in the text (DEF-11).
   Both were fixed (chapter 6).
8. **Wrote down the source of every personal statement** (chapter 2.7) and updated chapters 1, 2, 4, 6, 7 and 8, the README, AGENTS.md and
   the known limitations.

## What was used

All facts were accepted as the student wrote them. The assistant polished the wording ("write it properly and beautifully") and wrote
the Kazakh and English versions; the Russian is a cleaned-up version of the student's own sentences. Where the form asked for more than
the student gave, nothing was invented. How each unclear point was treated:

| The student wrote | The site says | Note |
|---|---|---|
| "ВТиПО (погугли как переводится)" | EN: Computer System and Software (CSS); RU: «Вычислительная техника и программное обеспечение (ВТиПО)»; KK: «Есептеу техникасы және бағдарламалық қамтамасыз ету» | the English and Kazakh names come from the KBTU website; the Russian expansion is the usual meaning of the abbreviation - to be confirmed by the student |
| "курс 3, 3 год обучения" | 3rd year, "Year 3 (current)" | no calendar years were added |
| "BINOM Қаныш Сатпаев, Астана", grades 9-11 | BINOM School named after Kanysh Satpayev, Astana; "Grades 9-11" | the spelling of the school name is the assistant's choice from public listings; to be confirmed |
| three subjects, one sentence each | three subjects, ordered by semester, one skill each | the skill is a short label taken from the student's own sentence; the form asked for two skills, the student gave none |
| "играл на домбре и на басе" | "the dombra and the bass" | the kind of bass instrument was not stated and was not guessed |
| "выиграл музыкальный конкурс", "выигрывал математические олимпиады" | two achievements labelled "Grade 9" and "Grades 9-11" | no competition level or place was stated, so none is shown; the explanation of the dombra as the traditional Kazakh two-stringed instrument is general knowledge, not a claim about the student |
| "Flutter приложение... заказ... ссылки нету" | project "Flutter application (commissioned)", status "Professional (private)", no link | the client is not named; the student can show it at the demo if asked |
| "Заняться инвестированием" | a third plan under the heading "Also on my list" | no time frame and no financial statement; the heading was added so that the plan is not forced into the short or long term |
| plans: "найти стажировку, работу... Сейчас активно ищу" | short-term plan; "become an influential person" as the long-term plan | the generic column headings "Next 12 months / 2-4 years / Long term" are interface text written before the facts arrived; the student gave no dates |
| skills to develop (not given) | web development, mobile development, Flutter, Kotlin | taken from the interests in the student's first line |
| public e-mail and GitHub | Contact page; the e-mail is assembled on click, the GitHub link is a normal link | the student chose a public address; the risk of spam is accepted and written down in chapter 2 |
| "на портрете только ты? да только я" | the portrait is used | no other person is shown, so no permission of a third person is needed |

## Problems

* **The request "launch through GitHub" could not be fulfilled as written** (see action 1). The assistant did not silently build a GitHub
  Pages site and did not silently skip the request: it publishes the repository on GitHub (the push itself is recorded in E-10) and tells
  the student what remains with InfinityFree. The student must create the InfinityFree account and upload the files personally.
* **Defect that appeared only with real content** (DEF-10). The layout had been checked with placeholders only, and the real labels ("Grades 9-11",
  "9-11 сыныптар") were longer than the column. This is the reason why the screenshots were looked at again after the facts arrived.
* **Languages.** The Kazakh and Russian texts were written by the assistant and must be proofread by the student (known limitation).
* **Unclear points** (school spelling, "bass", the Russian name of the programme, the generic horizon headings) are listed in the table
  above and in the hand-off message; the student has to confirm or correct them.

## Evaluation

* Good: the form made the answer complete and short, every statement on the site now has a source in the student's message (chapter 2.7),
  and the assistant kept to the facts instead of padding the site with invented detail.
* Weak: the facts were written quickly (spelling mistakes, no years, no levels or places for the competitions), so the content is
  correct but plain. More concrete facts from the student would make the site stronger without any extra work from the assistant.
* Weak: the plan "GitHub Pages" had to be dropped after re-reading the rules. The assistant could have asked the student first which
  hosting the teacher expects; it read the assignment instead, which was faster and answers the question from the primary source.
* Lesson: an AI assistant will follow a changed plan even when the changed plan breaks a rule of the assignment; the student has to
  check the rules, and the assistant should check them again whenever the plan changes.
