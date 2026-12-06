# 2. Content, privacy and ethical review (Task 2)

## 2.1 Principle

The AI assistant wrote the structure, the interface texts and the three translations of the navigation, buttons, validation messages, privacy statement and accessibility note. It did **not** invent any fact about the student. Every personal statement (headline, introduction, university facts, subjects, hobbies, achievements, projects, plans) is a visible `TODO:` placeholder that only the owner can replace, and a release build refuses to run while one remains (`T-16`, `T-19`). This is the main control against *false claims*, the most serious ethical risk of a vibe-coded personal site.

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
| Personal facts (headline, introduction, university, major, year, school, subjects, hobbies, achievements, activities, projects, plans) | kk, ru, en | **to be supplied by the student** | the student | the student publishes only what they are comfortable with | **placeholders, owner input needed** |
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
| E-mail address | public with protection | not written in the HTML; stored base64-encoded and shown only after a click; a dedicated address is recommended, not the main personal or university account |
| Social or professional profiles | public if the student adds them | configured in `site.config.json`, https only |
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
| False claims | The AI invents courses, achievements or skills, or the student overstates | no fact is generated; placeholders are visible and block the release build; the projects page shows a real status (academic, personal, team) and a "no public link" note instead of invented links | depends on the owner's honesty; the student remains responsible for every claim |
| Bias in generated text | Generated wording could stereotype, exaggerate or favour one language; translations could be less polished in Kazakh | neutral, factual interface language; alt text describes only what is visible and avoids ethnicity, age or character judgements; parity test `T-03`; Kazakh and Russian are written natively, not as word-for-word English; owner proofreading is a required open item | medium until a Kazakh and a Russian reader have proofread |
| Account security | Hosting, e-mail or repository accounts are taken over; credentials leak into the repository or the package | no secrets in the repository (scan in chapter 6); `.gitignore` excludes `.env` and key files; the package contains no passwords (`04_Demo.txt` says so); unique password and two-factor authentication are recommended for InfinityFree, e-mail and GitHub; FTP password is never stored in the project | low if the checklist is followed |
| Surveillance by third parties | Analytics, ads or fonts would leak visitors' data | none are used; CSP `default-src 'none'` blocks any attempt; visitors' only stored datum is their language choice in their own browser | very low |

## 2.5 Contact method

The contact page offers a form that builds an e-mail draft in the visitor's own mail application (nothing is posted, nothing is stored) and an "e-mail" button that reveals the address on request. Optional profile links can be added. No phone number or postal address exists anywhere. The form asks the visitor to confirm that they understand the message is sent from their own mail application.

## 2.6 Permission rule

No photograph or detail about another person is published. If the student later adds a team project photo or a teammate's name, written permission from that person must be obtained first and recorded in the inventory above.
