# 2. Content, privacy and ethical review (Task 2)

## 2.1 Principle

The AI assistant wrote the structure, the interface texts and the three translations of the navigation, buttons, validation messages, privacy statement and accessibility note. It did **not** invent any fact about the student. Every personal statement (headline, introduction, university facts, subjects, hobbies, achievements, projects, plans) comes from the student's own message of 2026-12-07 (exchange E-09); the assistant only polished and translated the wording and left out whatever the student did not say (for example skills, calendar years of study, ranks or levels of competitions). Until the facts arrived every one of them was a visible `TODO:` placeholder, and a release build still refuses to run while one remains (`T-16`, `T-19`). Section 2.7 traces each statement to its source. This is the main control against *false claims*, the most serious ethical risk of a vibe-coded personal site.

## 2.2 Content inventory (three languages)

All text lives in `src/content/kk.json`, `ru.json` and `en.json`; their structure is forced to be identical by the build (`T-03`). Non-text items are listed with source, owner and licence.

| Item | Languages | Source | Owner | Licence / permission | Status |
|---|---|---|---|---|---|
| Portrait photograph `portrait.jpg` (480 x 600, 30 KB) | all (alt text translated) | photograph supplied by the student in the chat | the student (the person shown) | all rights reserved by the student; the student consented by supplying it; EXIF/GPS metadata removed (`T-11`) | in use |
| Site icon `favicon.svg` | - | drawn for this project | the student | MIT (code licence) | in use |
| 14 interface icons (inline SVG in `icons.mjs`) | - | drawn for this project (simple geometric strokes), not copied from an icon set | the student | MIT | in use |
| Fonts | - | system font stack only; no font files are shipped | - | not applicable | in use |
| Interface texts: navigation, buttons, form labels, validation messages, 404, chooser, page metadata | kk, ru, en | written by the AI assistant, reviewed for parity by `T-03` | the student after review | MIT for the code, the student is responsible for the wording | **proofreading by the owner still open** |
| Privacy statement and accessibility note | kk, ru, en | written by the AI assistant | the student after review | as above | proofreading open |
| Personal facts (headline, introduction, university, major, year, school, subjects, hobbies, achievements, activities, projects, plans) | kk, ru, en | supplied by the student in the chat on 2026-12-07 (exchange E-09), polished and translated by the AI assistant; see 2.7 | the student | the student publishes only what they are comfortable with | in use; **Kazakh and Russian wording still to be proofread by the owner** |
| Certificates, diplomas, documents | - | none used | - | omitted by decision (documents must not be published) | omitted |
| Photographs or details of other people | - | none used | - | permission would be required first; none are published | omitted |
| Third-party code, images, fonts, trackers | - | none | - | none to declare | none |

## 2.3 Classification of personal details

| Detail | Class | Decision and reason |
|---|---|---|
| Full name | public | shown as the site identity; the student chose to publish it |
| Portrait photograph | public | the student's own photograph, neutral background, alternative text avoids sensitive attributes; metadata stripped |
| University (KBTU), major, year of study | public | required content of the brief |
| Previous high school (name, city only) | public | required content of the brief; no address |
| Names of completed subjects and what was learned | public | required; **grades are never shown** |
| Achievements, activities, hobbies | public if true and verifiable | the student decides; no certificates or documents attached |
| Projects and links | public only when safe | external links must be https; private repositories are not linked |
| Plans for study and career | public | chosen by the student |
| E-mail address | public with protection | not written in the HTML; stored base64-encoded and shown only after a click; a dedicated address is recommended; the student chose their personal Gmail address and accepts the spam risk; the same address is the author of every commit in the public GitHub repository, so it cannot be hidden from someone who reads the history |
| Social or professional profiles | public | the student added their GitHub profile `https://github.com/uudx` (profile page only; no repository is linked as a project); configured in `site.config.json`, https only |
| Phone number | **omitted** | not needed; test `T-11` fails if a phone-like number appears |
| Home address, exact location | **omitted** | only the city of the school or university may appear |
| ID numbers (IIN, passport), student ID | **omitted** | identifiers enable fraud; `T-11` rejects 12-digit numbers |
| Date of birth, family details | **omitted** | not needed for any requirement |
| Grades, transcripts, documents | **omitted** | prohibited by the assignment |
| Private photographs | **omitted** | the brief requires them to be behind authentication; there is none, so none are published |
| Personal data of other people | **omitted** | permission would be needed; none is used |

## 2.4 Privacy and ethical risk assessment

| Risk | What could go wrong | Controls in the product and process | Residual risk |
|---|---|---|---|
| Oversharing | The student publishes data that can be misused (phone, address, ID, grades) or can identify them offline | classification table above; automated privacy test `T-11`; no phone or address fields exist in the templates; the contact form sends nothing to the site; photo metadata removed | low, as long as the owner does not type private data into the content files; the review checklist in chapter 8 repeats this |
| Copyright | Use of images, icons, fonts or text the student has no right to | only the student's own photograph; original icons; system fonts; no third-party code (`T-10` rejects third-party resources); code under MIT; personal text and photo not licensed for reuse | low |
| False claims | The AI invents courses, achievements or skills, or the student overstates | no fact is generated: every statement is traced to the student's own message (section 2.7); unknown facts stayed visible placeholders and the release build still blocks them; the projects page shows a real status (academic, personal, team) and a "no public link" note instead of invented links | depends on the owner's honesty; the student remains responsible for every claim |
| Bias in generated text | Generated wording could stereotype, exaggerate or favour one language; translations could be less polished in Kazakh | neutral, factual interface language; alt text describes only what is visible and avoids ethnicity, age or character judgements; parity test `T-03`; Kazakh and Russian are written natively, not as word-for-word English; owner proofreading is a required open item | medium until a Kazakh and a Russian reader have proofread |
| Account security | Hosting, e-mail or repository accounts are taken over; credentials leak into the repository or the package | no secrets in the repository (scan in chapter 6); `.gitignore` excludes `.env` and key files; the package contains no passwords (`04_Demo.txt` says so); unique password and two-factor authentication are recommended for InfinityFree, e-mail and GitHub; FTP password is never stored in the project | low if the checklist is followed |
| Surveillance by third parties | Analytics, ads or fonts would leak visitors' data | none are used; CSP `default-src 'none'` blocks any attempt; visitors' only stored datum is their language choice in their own browser | very low |

## 2.5 Contact method

The contact page offers a form that builds an e-mail draft in the visitor's own mail application (nothing is posted, nothing is stored) and an "e-mail" button that reveals the address on request. Optional profile links can be added. No phone number or postal address exists anywhere. The form asks the visitor to confirm that they understand the message is sent from their own mail application.

## 2.6 Permission rule

No photograph or detail about another person is published. If the student later adds a team project photo or a teammate's name, written permission from that person must be obtained first and recorded in the inventory above.

## 2.7 Source of every personal statement

All statements below come from the student's message of 2026-12-07 (exchange E-09). The assistant changed wording, not content. Anything the student did not say was left out or phrased neutrally.

| Statement on the site | Source | Treatment by the assistant |
|---|---|---|
| Third-year student at KBTU in Almaty | student: "курс 3, 3 год обучения, Алматы" | copied; no calendar years were added because none were given |
| Major: "ВТиПО" = Computer System and Software (CSS); Kazakh: Есептеу техникасы және бағдарламалық қамтамасыз ету | student: "ВТиПО (погугли как переводится)" | translated by looking the programme up on the KBTU website (code 6B06102, searched 2026-12-07) |
| School: BINOM School named after Kanysh Satpayev, Astana, grades 9-11 | student: "BINOM Қаныш Сатпаев, Астана, с 9 по 11 класса" | the "School named after ..." wording follows public listings; spelling per language chosen by the assistant; the student should confirm the exact name |
| Interests: web development and mobile development (Flutter, Kotlin); goal: break into the world of programming and become an influential person in it | student | polished wording only |
| University life: useful knowledge, many friends, active participation in events | student | three highlights taken from the student's sentence |
| School life: studied diligently, many friends, volleyball, interesting stories | student | polished wording only |
| Subjects: Algorithmization (semester 3), Web programming (semester 4), Philosophy (semester 5), each with the student's one-line description | student | course titles translated; the "skills" chips restate the student's own words and add nothing |
| Hobbies: volleyball (trained for five years), the video game Dota 2, reading books | student | no titles, ranks or hours were invented |
| Achievements: music competition for the dombra (grade 9); mathematics olympiads (grades 9-11) | student | level and place of the competitions were not given, so none is claimed |
| Activity: orchestra in years 1-2, playing the dombra and the bass | student | the type of "bass" instrument was not stated and is kept neutral |
| Projects: Flutter application built to order in year 2 (no public link); computer games made in Unity in grades 7-11 | student | status "professional (private)" for the commissioned app; no features, client or results were invented; no repository is linked |
| Plans: internship or job in the field and real projects (actively searching now); influential person in programming; investing | student | no time horizon was given for investing, so it sits under "Also on my list" instead of being assigned to a period |
| Contact: public e-mail (revealed only after a click) and GitHub profile | student | chosen by the student |

Not used: the student's other public GitHub repositories (they were not offered as projects), certificates, grades, phone, address and identifiers.
