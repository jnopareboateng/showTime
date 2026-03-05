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
