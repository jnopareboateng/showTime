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

## 2026-04-03 (Bible asset + live-output reliability pass)
- Moved Bible XML source packs into repo-owned assets:
  - `resources/bible-imports/sources/`
- Updated manifests and docs to use repo-relative source paths instead of machine-specific `Downloads` paths.
- Added `AMP` to the tracked XML manifest and fixed the malformed `GNT` manifest key (`shortName`).
- Rebuilt `resources/db/bible.db` successfully with:
  - `NKJV`
  - `AMPC`
  - `AMP`
  - `NLT`
  - `TPT`
  - `GNT`
- Fixed live-output bootstrapping so the first direct live send can replay onto a newly created output window instead of waiting for a second verse/navigation event.
- Fixed Bible chapter-pane navigation to move focus and scroll with the active verse instead of leaving keyboard focus on an older verse button.
- Aligned the Songs tab header rails and replaced the two top search inputs with shared UI primitives (`Input`, `Button`) instead of ad hoc markup.

## 2026-04-03 (Operator workflow expansion pass)
- Added persistent projection font settings:
  - `projectionBodyFontScale`
  - `projectionReferenceFontScale`
- Exposed projection controls in the content-panel header so operators can raise body/reference sizes without editing code.
- Increased scripture reference sizing on generated verse slides so book/chapter/verse lines are readable on the live display by default.
- Added a real `Media` content tab for image-first workflows:
  - import images into the app media store
  - list/search imported media
  - preview/send image slides
  - add image slides to the current service
- Implemented media IPC + persistence:
  - `src/main/db/media-queries.ts`
  - `src/main/ipc/media-handlers.ts`
- Extended shared slide backgrounds with local file-backed image sources and enabled `file:` CSP for renderer/output windows.
- Upgraded the output renderer and operator thumbnails to render image-backed slides instead of black placeholders.
- Reworked Songs tab into a library-first workflow:
  - local search now matches title, artist, and stored lyrics text
  - community import remains available
  - added manual song authoring with a lightweight rich-text editor
  - manual songs save into the same reusable library and can be added directly to service
- Added shared UI primitives used by the new flow:
  - `Badge`
  - `Card`
  - `RichTextEditor`
