# ShowTime Project Memory

## Project
- Name: ShowTime
- Owner: Joshua
- Repo: `showTime`
- Primary branch: `main`

## Current Product Direction
- Keyboard-first live presentation app.
- Priorities:
  - Reliable service queue ordering.
  - Fast scripture workflow (search, collect, queue).
  - Clear LIVE vs preview semantics.
  - Low-friction operator UX under pressure.

## Architecture Notes
- Electron app with split processes:
  - `src/main`: IPC handlers, window lifecycle, DB access.
  - `src/preload`: typed bridge (`window.api`, `window.outputApi`).
  - `src/renderer`: operator UI (React + Zustand).
  - `src/output`: projected output renderer.
- State stores:
  - `usePlaylistStore`: queue, active item/slide, reorder, movement.
  - `useBibleStore`: translation, shorthand, last passage, scripture collection.
  - `useDisplayStore`: output state + current live slide.

## Working Agreements
- Keep diffs focused and reviewable.
- Fix root causes over temporary patches.
- Validate with `yarn typecheck` and `yarn build` before handoff.
- Treat `.gitignore` as strict boundary for local artifacts.

## Active Issues to Monitor
- Electron-only interaction parity (drag/drop + keyboard in LIVE mode) needs manual smoke checks.
- Test coverage is now present but still narrow (lyrics import + parser utilities only).

## 2026-03-05 Additions
- Lyrics community import now has a concrete implementation path:
  - Electron main -> Python Crawl4AI runner subprocess.
  - Consent gate uses `settings.communityImportConsent`.
  - Songs tab includes search/fetch/review/save flow.
- Song library IPC and DB plumbing exists for:
  - list/get/save/delete songs
  - community search/fetch/save
- New baseline tests exist for response schema validation and lyrics chunking utils.
- Output transitions now use eased crossfade and no longer flash during slide switch.
- LIVE mode has hard-default arrow-key navigation:
  - Right/Down -> next
  - Left/Up -> previous
- Active branch for current polish track:
  - `feature/ui-polish-lyrics-loading-metadata`
