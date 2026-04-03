# Update Log

## 2026-02-20
- Bootstrapped project memory files in-repo.
- Added a dedicated checkable TODO tracker in `docs/TODO.md`.
- Captured current architecture and execution priorities for continuity across sessions.

## 2026-03-05
- Attached local workspace to GitHub remote with local identity `jnopareboateng`.
- Created three active worktrees for backend, UI, and docs/tests tracks.
- Added consent-gated lyrics community import via Crawl4AI subprocess bridge.
- Extended song IPC/preload contracts and added song DB query module.
- Implemented Songs tab community search/fetch/review/save UX.
- Added first automated tests for crawl response parsing and lyrics chunking.
- Added `docs/spec.md`, `docs/plan.md`, and `docs/implementation.md`.
- Reworked operator UI layout with draggable split panes for better workspace control.
- Cleaned up transport bar visual density and removed top live border strip.
- Fixed live output behavior to auto-target external display when available.
- Smoothed output slide transitions using eased crossfades.
- Added blocking loading overlay for lyrics import search/fetch/save flow.
- Added stronger song metadata capture before saving imported lyrics.
- Fixed output slide flicker by stabilizing post-swap render state in WebGL transition loop.
- Added LIVE-mode arrow-key navigation defaults (Left/Up previous, Right/Down next).
- Created and pushed feature branch:
  - `feature/ui-polish-lyrics-loading-metadata`

## 2026-03-06
- Added optional community Bible translation import path to DB builder:
  - `resources/bible-imports/manifest.json`
  - supports `sqlite` and `jsonl` source packs
- Added `bible-eng-db` source support for API-style chapter JSON SQLite bundles.
- Smoke-tested import from local `Downloads/bible.eng.db` for `BSB`.
- Added `xml-bible` source support for files like `EnglishNKJBible.xml`.
- Smoke-tested XML imports from `Downloads` for `NKJV`, `AMPC`, and `NLT`.
- Added starter manifest examples for `NKJV`, `TPT`, and `AMPC`:
  - `resources/bible-imports/manifest.example.json`
- Added implementation guide for version imports:
  - `docs/bible-versions.md`
- Added root `README.md`.

## 2026-03-14
- Repaired broken Windows Node activation by moving `nvm4w` root to `C:\nvm4w` and revalidating `nvm use 22`.
- Added repo Node pinning with `.nvmrc`.
- Installed working npm-based `codex` and `gemini` CLIs.
- Ran validation gates successfully:
  - `yarn typecheck`
  - `yarn test`
  - `yarn build`
- Automated a dual-screen Electron audit and saved artifacts under `docs/audit-assets/`.
- Added runtime repair, UI audit, and UI revision backlog docs in `docs/`.
- Made live-output targeting explicit in the transport/workspace UI by surfacing the active live display.
- Fixed prep/live separation so prep scripture actions do not spawn audience output windows.
- Fixed live exit so the second-screen output window is destroyed instead of staying black.
- Moved operator window sizing onto the display work area to avoid taskbar overlap.
- Replaced the draggable horizontal split with a stable operator-first layout split.
- Hid the media rail by default and improved preview typography/readability.
- Added a root `AGENTS.md` contributor guide covering repo structure, commands, testing, and PR expectations.
- Restored the horizontal divider with a cleaner resize handle and rebuilt the operator shell around a denser control-room layout.
- Reworked the scripture workbench with a larger lookup panel, compressed chapter header, and smaller tab/header chrome.
- Captured redesign screenshots:
  - `docs/audit-assets/operator-redesign-initial-2026-03-14.png`
  - `docs/audit-assets/operator-redesign-scripture-2026-03-14.png`

## 2026-03-21
- Performed extensive UI audit and premium polish pass across the entire application.
- Refined global design system:
  - Added centralized color tokens in `globals.css` (`--bg-app`, `--bg-panel`, etc.).
  - Standardized typography with `.text-title`, `.text-meta`, and `.text-label` classes.
  - Improved scrollbar aesthetics with a subtle, rounded design.
- Unified component sizing:
  - Standardized primary inputs and action buttons to `h-10`.
  - Standardized secondary controls and tabs to `h-9`.
- Enhanced Scripture Workbench (BibleTab):
  - Relocated and styled "Live Range" indicator for better visibility and context.
  - Improved verse navigation with better contrast and active state highlighting.
  - Fixed Bible version toggle to update live display immediately in LIVE mode.
- Redesigned Songs Tab:
  - Created cleaner empty states for library and community search.
  - Refined search result layout and metadata display.
- Overhauled Slides Interface:
  - Implemented responsive grid zoom with a slider and column indicator.
  - Added "Live Edit" badge and refined typography for the inline slide editor.
- Polished Operator Console:
  - Standardized RailButtons with modern glassmorphism styles.
  - Improved "Live" and "Queued" status indicators with pulsing dots and clearer labeling.
- Validated all changes with `yarn typecheck` and `yarn build`.
- Updated `.gitignore` to exclude local logs, screenshots, and Node environment files.

## 2026-03-22
- Hardened backend-only runtime paths:
  - Packaged community lyrics import now fails fast with an explicit error instead of relying on a local `.venv` and `scripts/crawl4ai_runner.py`.
  - Electron renderer windows now run with sandboxing enabled where the preload bridge is sufficient.
  - External link opening is restricted to `http` and `https` URLs.
  - Output windows attempt to rehome to another attached display on disconnect before falling back to reconnect handling.

## 2026-04-03
- Moved Bible source XML files out of `Downloads` and into `resources/bible-imports/sources/`.
- Updated `resources/bible-imports/manifest.json` to use relative repo paths, added `AMP`, and fixed the broken `GNT` entry key.
- Rebuilt `resources/db/bible.db` successfully with `NKJV`, `AMPC`, `AMP`, `NLT`, `TPT`, and `GNT`.
- Fixed live-output replay so going live or sending directly to a freshly created output window shows the current item immediately.
- Fixed Bible chapter-pane keyboard navigation to focus and scroll the active verse card.
- Aligned Songs tab top rails and switched the primary search controls there onto shared UI primitives.
- Added persistent projection font controls for body/reference text on newly generated scripture/song slides.
- Added an operator-facing `Media` tab with image import/list/preview/add-to-service flow.
- Added media DB queries + IPC handlers and enabled image-backed slide rendering in both operator preview and audience output.
- Reworked Songs tab to support manual song authoring via a lightweight rich-text editor and save reusable songs into the local library.
- Added current-state UI audit and redesign plan docs:
  - `docs/ui-audit-2026-04-03.md`
  - `docs/ui-redesign-plan-2026-04-03.md`
