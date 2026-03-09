# ShowTime — Sprint Roadmap

> Source of truth for feature scope and sequencing.
> Aligned with PRD v0.2 phases (M1-3 Foundation → M4-6 Core → M7-9 Polish).
> Updated: 2026-02-20

---

## Legend

| Symbol | Meaning |
|--------|---------|
| ✅ | Done and verified |
| 🔄 | In progress / partially done |
| ⬜ | Not started |
| 🔒 | Blocked (dependency listed) |

---

## Sprint 1 — Foundation `M1` ✅

**Goal:** Working Electron shell with dual windows, DB, IPC, and type system.

| # | Item | Status |
|---|------|--------|
| 1.1 | Electron 33 + electron-vite + TypeScript 5 strict | ✅ |
| 1.2 | Dual window: operator + output (separate BrowserWindows) | ✅ |
| 1.3 | Preload context bridges (operator.ts, output.ts) | ✅ |
| 1.4 | Shared type system (`src/shared/types/`) | ✅ |
| 1.5 | IPC channel registry (`ipc-channels.ts`) | ✅ |
| 1.6 | Zustand stores: app, bible, display, playlist | ✅ |
| 1.7 | better-sqlite3 v12 compiled for Electron 33 | ✅ |
| 1.8 | Bible DB: KJV + NIV, 31 102 verses, FTS5 index | ✅ |
| 1.9 | WebGL output renderer (no Three.js, no HTML5 video) | ✅ |
| 1.10 | Tailwind CSS 3 + design tokens in `tailwind.config.ts` | ✅ |
| 1.11 | `npm run build:bible-db` build script (uses sql.js) | ✅ |
| 1.12 | electron-builder config (`electron-builder.yml`) | ✅ |

---

## Sprint 2 — Core Operator Workflow `M2–M3` 🔄

**Goal:** A working operator can run a full Sunday service — slides, scripture, and service order — without leaving the app.

### UI / Layout
| # | Item | Status |
|---|------|--------|
| 2.1 | PREP / LIVE mode switch (no state loss, <100ms) | ✅ |
| 2.2 | Broadcast control-room UI aesthetic (dark, obsidian) | ✅ |
| 2.3 | Dual monitor preview: PROGRAM (xl, 480×270) + NEXT (sm) | ✅ |
| 2.4 | TransportBar: Prev / Next / Blackout / White / Logo / Clear | ✅ |
| 2.5 | Content panel with tabs: Slides · Scripture · Songs | ✅ |
| 2.6 | Slide thumbnail tray (horizontal, click to jump) | ✅ |
| 2.7 | Live state badge (LIVE · BLACKOUT · WHITE · LOGO · CLEAR) | ✅ |

### Service Order (Playlist)
| # | Item | Status |
|---|------|--------|
| 2.8 | Service order panel: compact (LIVE) + full (PREP) | ✅ |
| 2.9 | Drag-and-drop item reorder (`@dnd-kit/core`) | ✅ |
| 2.10 | Keyboard reorder: `Alt+↑` / `Alt+↓` | 🔄 |
| 2.11 | New / Open / Save playlist IPC handlers | ✅ |
| 2.12 | Auto-save on change (`services/autosave.ts`) | ✅ |
| 2.13 | Inline playlist rename (click-to-edit, Enter/Esc) | ⬜ |

### Scripture Tab
| # | Item | Status |
|---|------|--------|
| 2.14 | Single-input reference search (no phase-switching) | ✅ |
| 2.15 | Inline ghost-text book completion | ✅ |
| 2.16 | Auto-resolve book when digit typed (no mandatory Tab) | ✅ |
| 2.17 | Frontend ranking: prefix-first (John before Joshua for "Jo") | ✅ |
| 2.18 | Send to output on Enter (even without Tab) | ✅ |
| 2.19 | FTS5 full-text verse search | ✅ |
| 2.20 | Translation switch — live re-send of current passage | ✅ |
| 2.21 | Scripture collection: add, reorder, remove, clear | ✅ |
| 2.22 | Add All to Service (creates playlist if none exists) | ✅ |
| 2.23 | "Return to playlist" action after ad-hoc scripture send | ✅ |

### Keyboard Shortcuts
| # | Item | Status |
|---|------|--------|
| 2.24 | Space / Enter → advance | ✅ |
| 2.25 | Backspace / ← → previous | ✅ |
| 2.26 | B / W / L / Esc → blackout / white / logo / clear | ✅ |
| 2.27 | Ctrl+F / `/` → bible search | ✅ |
| 2.28 | Ctrl+T → cycle translation | ✅ |
| 2.29 | Ctrl+1–9 → jump to item | ✅ |
| 2.30 | F11 → fullscreen output | ✅ |

---

## Sprint 3 — Song Library `M4` ⬜

**Goal:** Operators can search, browse, and display song lyrics from a built-in library or imported files.

### Song Database
| # | Item | Status |
|---|------|--------|
| 3.1 | `songs` SQLite table: id, title, artist, lyrics_json, created_at | ⬜ |
| 3.2 | FTS5 search on title + lyrics | ⬜ |
| 3.3 | `song:*` IPC handlers: search, get, create, update, delete | ⬜ |

### Song Import
| # | Item | Status |
|---|------|--------|
| 3.4 | Plain-text import (title on line 1, blank-line sections) | ⬜ |
| 3.5 | OpenLyrics XML import (`.xml`) | ⬜ |
| 3.6 | CCLI SongSelect import (`.usr` / `.sng` files) | ⬜ |
| 3.7 | Duplicate detection on import | ⬜ |

### Songs Tab (SongsTab.tsx)
| # | Item | Status |
|---|------|--------|
| 3.8 | Full library search panel (left column) | ⬜ |
| 3.9 | Song preview with section breakdown (right column) | ⬜ |
| 3.10 | Add song to service order → auto-generates slides | ⬜ |
| 3.11 | Section labels: Verse 1 / Chorus / Bridge / Outro | ⬜ |

### Slide Auto-generation
| # | Item | Status |
|---|------|--------|
| 3.12 | `createSongSlides(song, theme)` — splits lyrics to slides | ⬜ |
| 3.13 | Configurable lines-per-slide (default: 4) | ⬜ |

---

## Sprint 4 — Themes + Media Library `M5` ⬜

**Goal:** Operators can set visual themes for slides and import background images/videos.

### Theme System
| # | Item | Status |
|---|------|--------|
| 4.1 | `Theme` type: background + titleFont + bodyFont | ✅ (type only) |
| 4.2 | Built-in themes: `default-dark`, `worship-dark`, `clean-white` | ⬜ |
| 4.3 | Theme picker in content panel / slide settings | ⬜ |
| 4.4 | Theme editor: font family, size, color, shadow, alignment | ⬜ |
| 4.5 | Background types: solid color, gradient, image, video | ✅ (type only) |
| 4.6 | Per-item theme override in service order | ⬜ |

### Media Library
| # | Item | Status |
|---|------|--------|
| 4.7 | `MediaAsset` type: image / video / audio | ✅ (type only) |
| 4.8 | Media import: drag-drop or file picker | ⬜ |
| 4.9 | Thumbnail generation for images and video keyframes | ⬜ |
| 4.10 | Media panel: grid view, filter by type/tag | ⬜ |
| 4.11 | Drag media from library → service order as background | ⬜ |
| 4.12 | Video loop / mute controls on active slide | ⬜ |
| 4.13 | WebGL video texture rendering in output window | ⬜ |

---

## Sprint 5 — Slide Editor + Presenter Tools `M6` ⬜

**Goal:** Operators can build and edit custom slides in-app, not just auto-generated ones.

| # | Item | Status |
|---|------|--------|
| 5.1 | Slide editor canvas (WYSIWYG, 16:9) | ⬜ |
| 5.2 | Text block add / move / resize / delete | ⬜ |
| 5.3 | Font controls per text block | ⬜ |
| 5.4 | Slide duplicate, reorder within item | ⬜ |
| 5.5 | Operator notes field per slide (not shown on output) | ✅ (type only) |
| 5.6 | Presenter countdown timer overlay | ⬜ |
| 5.7 | Stage display window (confidence monitor) | ⬜ (type: `OutputRole.stage`) |
| 5.8 | Stage display: current slide + next slide + notes + clock | ⬜ |

---

## Sprint 6 — Display Profiles + Settings `M7` ⬜

**Goal:** Multi-display configuration, user-customisable shortcuts, and full settings screen.

### Display Profiles
| # | Item | Status |
|---|------|--------|
| 6.1 | `DisplayProfile` + `OutputAssignment` types | ✅ (type only) |
| 6.2 | Auto-detect connected displays (`electron.screen.getAllDisplays`) | ⬜ |
| 6.3 | Assign role per display: live / stage / stream / unassigned | ⬜ |
| 6.4 | Display profile create / switch / delete | ⬜ |
| 6.5 | Output rotation support (0° / 90° / 180° / 270°) | ⬜ |
| 6.6 | Projection latency mode: quality vs low-latency | ⬜ |

### Settings Screen
| # | Item | Status |
|---|------|--------|
| 6.7 | Settings page (accessible from toolbar) | ⬜ |
| 6.8 | Keyboard shortcut remapping UI | ⬜ |
| 6.9 | Default translation picker | ✅ (stored, no UI) |
| 6.10 | Bible autocomplete delimiter: space / tab / both | ⬜ |
| 6.11 | Media store path configuration | ⬜ |
| 6.12 | Undo depth setting | ⬜ |
| 6.13 | Dark / light / system theme switch | ⬜ |

---

## Sprint 7 — Quality + Release `M8–M9` ⬜

**Goal:** Production-ready: tested, packaged, and auto-updatable.

| # | Item | Status |
|---|------|--------|
| 7.1 | Undo system (undoDepth from settings, Ctrl+Z) | ⬜ |
| 7.2 | Store unit tests: `playlist-store`, `bible-store` | ✅ |
| 7.3 | Integration test: scripture collection → queue append | ⬜ |
| 7.4 | Electron smoke checklist (manual pre-release) | ⬜ |
| 7.5 | Packaging: macOS `.dmg`, Windows `.exe` via electron-builder | ⬜ |
| 7.6 | Code-signing (macOS notarisation, Windows Authenticode) | ⬜ |
| 7.7 | Auto-update (electron-updater + GitHub Releases) | ⬜ |
| 7.8 | Crash reporting / telemetry opt-in | ⬜ |
| 7.9 | Repo hygiene: gitignore large SQL files, lockfile policy | ⬜ |

---

## Currently Active — Sprint 2 Close-out

Remaining items before Sprint 3 begins:

1. **⬜ 2.10** Keyboard reorder (`Alt+↑` / `Alt+↓`) in both PREP and LIVE
2. **⬜ 2.13** Inline playlist rename (click-to-edit)
3. **⬜ 2.23** "Return to playlist" indicator after ad-hoc scripture send
4. **⬜ 2.30** F11 fullscreen for output window
5. **⬜ 7.2** First store tests (`playlist-store`, `bible-store`) — can run in parallel

---

## Key Files by Sprint

| Sprint | Key files |
|--------|-----------|
| S1 | `src/main/db/`, `src/shared/`, `src/preload/`, `src/output/` |
| S2 | `src/renderer/components/`, `src/renderer/stores/`, `src/renderer/hooks/` |
| S3 | `src/main/db/song-queries.ts` (new), `src/renderer/components/content-panel/SongsTab.tsx` |
| S4 | `src/renderer/components/media-library/`, `src/main/services/media-import.ts` (new) |
| S5 | `src/renderer/components/slide-editor/` (new), `src/output/renderer/` |
| S6 | `src/renderer/components/settings/` (new), `src/main/services/display-manager.ts` |
| S7 | `tests/`, `electron-builder.yml`, GitHub Actions CI |
