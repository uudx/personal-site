# E-03 and E-04 - The student's name and the portrait (two short student prompts, sent while the assistant was working)

**Prompt author:** the student. **Times:** 19:51 UTC (name, E-03) and 19:52 UTC (photo, E-04).

## E-03 - Prompt (verbatim)

```
короче меня зовут Amambay Nurzhan
```

English: "in short, my name is Amambay Nurzhan."

**Response.** No text reply; the assistant acted within seconds. At 19:52:03-19:52:07 it edited the three content files
(`kk`, `ru`, `en`) and the site configuration so that the name appears in the page title, the header brand, the home
heading and the footer. The student wrote "Amambay Nurzhan" (surname first, as in the university list); the site shows the
name as **Nurzhan Amambay** (given name first, the usual order for a website) and the documents keep "Amambay Nurzhan".
The assistant chose this and the student can change it in one place (`site.config.json`, `name` in the content files).

## E-04 - Prompt (verbatim, with one attached image)

```
модешь эту фотку закинуть
```

English: "can you put this photo in" - the message carried a portrait photograph as an image attachment.

**Response (actions, 19:52-19:56 UTC).**

* The attachment existed only inside the conversation, not as a file on disk. The assistant searched the usual folders, found
  nothing, and then extracted the image from the session transcript with a small script (list the base64 image blocks, pick
  the one that belongs to this message, write it to disk).
* The image was converted to a web-sized JPEG of **30.6 KB** (original dimensions kept in proportion), saved as the portrait
  and referenced from `site.config.json`. Alternative text was written in Kazakh, Russian and English.
* The build gained a check: if the configured photo file is missing, the build fails (this became review finding R-03, E-07).

## What was used

All of it. The photo was shown to the assistant by the student, who is the person on it; no other person's photo is on the site.

## Problems

* The first attempt (searching the disk) found nothing; the workaround (reading the transcript) is a tooling detail, not a
  good general method. It is recorded here because it is exactly the kind of thing the student should know happened.
* The alternative text describes only what is visible (a portrait of the site owner); it contains no private details.
  The student should check it once the real final text is decided.

## Evaluation

Quick and correct, but the surname/given-name order is a decision that was made for the student. It is listed in the hand-off
message so that it is a conscious decision of the owner.
