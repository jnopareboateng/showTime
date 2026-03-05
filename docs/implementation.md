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
