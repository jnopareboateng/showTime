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
  - `useDisplayStore` now also tracks the active live display id for operator-visible routing.

## Working Agreements
- Keep diffs focused and reviewable.
- Fix root causes over temporary patches.
- Validate with `yarn typecheck` and `yarn build` before handoff.
- Treat `.gitignore` as strict boundary for local artifacts.
- Root `AGENTS.md` is the contributor-facing quick guide; keep it concise and aligned with current scripts/tooling.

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

## 2026-03-06 Additions
- Bible DB builder now supports optional community translation packs via
  `resources/bible-imports/manifest.json`.
- Supported import sources:
  - `sqlite` via configurable SQL query
  - `jsonl` with `book/chapter/verse/text` payload lines
- Also supports API-style `bible.eng.db` chapter JSON bundles via source type `bible-eng-db`.
- Also supports `xml-bible` source packs (`English<VersionTag>Bible.xml`).
- Starter examples added for `NKJV`, `TPT`, `AMPC` (manifest template only).
- Local smoke import verified for `NKJV`, `AMPC`, and `NLT` from Downloads XML files.

## 2026-03-14 Additions
- Windows Node tooling is stable again only after moving `nvm4w` root to `C:\nvm4w`.
- PowerShell needs `RemoteSigned` at current-user scope for npm/yarn shim scripts to work cleanly.
- Repo now pins Node with `.nvmrc = 22`.
- Official CLIs installed via npm:
  - `@openai/codex`
  - `@google/gemini-cli`
- Dual-screen audit confirmed:
  - operator launches on primary at `1440x900`
  - live output window lands fullscreen on the external display
- Fullscreen output screenshots taken through Playwright are not trustworthy for this app's output surface; use OS/window-handle or main-process capture for audience-screen evidence.
- Prep mode must never send audience output.
- Live exit should destroy output windows, not paint them black.
- The operator shell needs a draggable horizontal divider, but the handle must resize cleanly without distorting the preview surfaces.
- Operator-shell direction for the current redesign:
  - smaller program monitor
  - stronger next/context column
  - denser scripture workbench
  - media hidden by default

## 2026-03-21 Additions
- Premium UI design system implemented:
  - Dark-mode optimized color palette with high-contrast semantics.
  - Hierarchical typography system (Title, Meta, Label).
- UI Consistency pass:
  - Standardized `h-10` / `h-9` sizing across all modules.
  - Sentence-case headers and labels applied globally.
- Slides Grid Zoom added to `ContentPanel`.
- "Live Range" anchoring fixed in `BibleTab`.
- Operator console status indicators (Live/Queued) refined for production clarity.
- Active branch for current UI polish:
  - `feature/ui-polish-lyrics-loading-metadata`

## 2026-03-22 Additions
- Packaged community lyrics import is now fail-fast instead of silently depending on a local `.venv` and `scripts/crawl4ai_runner.py`.
- Electron window sandboxing was tightened where the preload bridge is sufficient.
- Display removal now attempts to rehome an output window to another attached display before falling back to reconnect logic.

## 2026-04-03 Additions
- Bible import sources are now expected inside `resources/bible-imports/sources/`, not user-specific `Downloads` paths.
- `resources/bible-imports/manifest.json` must use relative paths when the assets live in the repo.
- Current tracked community Bible set in-repo:
  - `NKJV`
  - `AMPC`
  - `AMP`
  - `NLT`
  - `TPT`
  - `GNT`
- Live-output reliability depends on replaying the last audience state when a live output window is created after the operator has already prepared content.
- Bible keyboard navigation should move DOM focus with the active verse; otherwise the pane visually lies about what is current.
- Projection font sizing is now a persisted operator setting, not a hardcoded constant:
  - `projectionBodyFontScale`
  - `projectionReferenceFontScale`
- Image media now has a first-class path through the product:
  - SQLite metadata
  - app-managed media store
  - content-panel media tab
  - image-backed slide preview/output rendering
- The current media implementation is intentionally image-first; video/audio should layer onto the same asset model instead of reintroducing a separate side-path.
- The current lyrics rich-text editor is lightweight and browser-native; if richer document semantics are needed later, replace it with a real editor framework instead of stretching the temporary editor too far.
- Current audit baseline for iterative UI review is documented in:
  - `docs/ui-audit-2026-04-03.md`
  - `docs/ui-redesign-plan-2026-04-03.md`
