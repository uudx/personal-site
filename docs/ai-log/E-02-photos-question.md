# E-02 - "Tell me if photos are needed" (student prompt, sent while the assistant was working)

**Prompt author:** the student. **Time:** about 19:41 UTC, between the first plan and the first commit.

## Prompt (verbatim)

```
если фотки нкжно будет вставить то скажи и тл
```

English: "if photos need to be inserted, tell me, and ..." (the message ends in a typo; the meaning is clear from the first half).

## Response (complete)

The assistant sent one short line to the student (19:41:37 UTC) and kept working:

```
Понял. В конце скажу, какие фото нужны и в каком виде. Пока строю каркас сайта и документы.
```

English: "Understood. At the end I will say which photos are needed and in what form. For now I am building the skeleton of the site and the documents."

## What was used / what changed

* The site was built so that **photos are optional**: a portrait is configured in `site.config.json` (`photo.file`) and
  every image has alternative text in all three languages. Without a photo the layout does not break.
* The promise "at the end I will say which photos are needed" became a section in the final hand-off message and in
  chapter 2 of the report (content plan: which photos, what size, who may be shown).

## Problems

* The assistant cannot know which photos the student owns or is allowed to publish. It must not use stock photos
  of "a student" as if they were the student, so it asked instead of guessing.
* Privacy rule adopted from this exchange (chapter 2): only photos of the student; no photos of other people without their
  permission; file names and metadata of images must not reveal private data (the portrait is re-encoded, metadata dropped).

## Evaluation

Small exchange, but it shows the right division: the assistant builds the container, the student supplies the personal material.
