# Bible Versions: NKJV, TPT, AMPC

## PRD alignment

`ShowTime_PRD_v0.2.docx` (`2.3.1 Bible Engine`) calls for:
- local-first translations
- `NKJV` in installed versions
- additional community-loaded versions like `TPT` and `AMPC` where licensing permits

The build pipeline now supports this through optional import packs.

## How it works

`scripts/build-bible-db.ts` loads:
1. bundled `KJV.sql`
2. bundled `NIV_bible.sql`
3. optional community packs listed in:
   - `resources/bible-imports/manifest.json`

If the manifest is missing, build continues with KJV/NIV only.

## Add NKJV / TPT / AMPC

1. Put licensed source files in `resources/bible-imports/`.
2. Create `resources/bible-imports/manifest.json` from `resources/bible-imports/manifest.example.json`.
3. Run:
   - `yarn build:bible-db`
4. Launch the app and confirm these translations appear in the Scripture translation picker.

## Supported source formats

### `sqlite`

Manifest entry:

```json
{
  "shortName": "NKJV",
  "name": "New King James Version",
  "sourceType": "sqlite",
  "path": "nkjv.sqlite",
  "query": "SELECT book_id AS bookId, chapter, verse, text FROM verses"
}
```

### `jsonl`

One JSON object per line with `book` (or `bookId`), `chapter`, `verse`, `text`.

Example line:

```json
{"book":"John","chapter":3,"verse":16,"text":"For God so loved the world..."}
```

### `bible-eng-db` (your API-style bundle)

For files shaped like `bible.eng.db` (tables like `Translation`, `Book`, `Chapter` with chapter JSON):

```json
{
  "shortName": "BSB",
  "name": "Berean Standard Bible",
  "sourceType": "bible-eng-db",
  "path": "C:/Users/Mecha Mino 5 Outlook/Downloads/bible.eng.db",
  "translationId": "BSB"
}
```

Use the DB `Translation.id` value as `translationId`.

### `xml-bible` (English<VersionTag>Bible.xml)

For files like `EnglishNKJBible.xml`, `EnglishAmplifiedClassicBible.xml`:

```json
{
  "shortName": "NKJV",
  "name": "New King James Version",
  "sourceType": "xml-bible",
  "path": "C:/Users/Mecha Mino 5 Outlook/Downloads/EnglishNKJBible.xml"
}
```

## Licensing note

Do not scrape or import copyrighted texts without rights. Use licensed copies or approved provider exports.
![alt text](image.png)![alt text](image-1.png)