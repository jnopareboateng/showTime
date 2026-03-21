# Implementation Log

## 2026-03-05
- Attached local workspace to `origin` (`jnopareboateng/showTime`) with local git identity `jnopareboateng`.
- Added 3 parallel worktrees:
  - `showTime-backend`
  - `showTime-ui`
  - `showTime-docs`
- Installed and configured:
  - Node `v22.22.1`
  - Yarn `1.22.22`
  - `uv` + `.venv`
  - Python packages: `crawl4ai`, `python-docx`, `pdf2image`
- Implemented backend community lyrics pipeline:
  - New song/community IPC channels.
  - New DB query module for song CRUD + save imported lyrics.
  - New Crawl4AI service bridge and Python runner script.
- Implemented UI flow in Songs tab:
  - Consent gate
  - Community search/fetch
  - Pre-save editable draft
  - Save to local library
  - Add song to service queue
- Added tests:
  - `src/main/services/crawl4ai-service.test.ts`
  - `src/shared/lyrics-utils.test.ts`

## 2026-03-05 (UI/Display pass)
- Reworked top transport bar styling for a cleaner, less noisy control surface.
- Added draggable split handles for workspace panes:
  - Left service pane width
  - Right media pane width (Prep)
  - Bottom content pane height
- Removed hardcoded content panel height to honor live pane resizing.
- Added default live output bootstrap in display IPC:
  - If no output window exists, auto-create one.
  - Prefer non-primary (external) display when available.
- Updated Go Live behavior to explicitly assign output display before switching mode.
- Enabled output window fullscreen for live role in dev and packaged runs.

## 2026-03-05 (Transition + Lyrics UX pass)
- Smoothed output transitions with cubic easing and improved baseline durations for more fluid slide changes.
- Added full-process loading overlay in Songs tab for community lyrics pipeline:
  - search stage
  - fetch/parse stage
  - save stage
- Improved imported song quality gate:
  - title required before save
  - metadata capture before save (artist, CCLI number, copyright)
  - preserved source URL and editable draft before commit
- Improved local song cards to surface key metadata (artist/import source/CCLI).

## 2026-03-06 (Bible versions import path)
- Extended `scripts/build-bible-db.ts` to support optional translation imports from:
  - `resources/bible-imports/manifest.json`
  - source type `sqlite` (custom query)
  - source type `jsonl` (book/chapter/verse/text)
- Added source type `bible-eng-db` for API-style SQLite bundles with chapter JSON payloads.
- Added source type `xml-bible` for files like `EnglishNKJBible.xml`.
- Added flexible book normalization for import rows (`bookId`, numeric ids, and common aliases).
- Added community import examples for `NKJV`, `TPT`, and `AMPC`:
  - `resources/bible-imports/manifest.example.json`
- Added usage guide:
  - `docs/bible-versions.md`
- Smoke-tested import from `C:/Users/Mecha Mino 5 Outlook/Downloads/bible.eng.db` (`BSB` -> 31,086 verses).
- Smoke-tested XML imports from `Downloads`:
  - `NKJV` -> 31,102 verses
  - `AMPC` -> 31,097 verses
  - `NLT` -> 31,101 verses
- Added repository `README.md` with setup + Bible import workflow.
