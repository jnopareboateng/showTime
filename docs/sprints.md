# ShowTime â€” Sprint Roadmap

> Source of truth for feature scope and sequencing.
> Aligned with PRD v0.2 phases (M1-3 Foundation â†’ M4-6 Core â†’ M7-9 Polish).
> Updated: 2026-02-20

---

## Legend

| Symbol | Meaning |
|--------|---------|
| âœ… | Done and verified |
| ðŸ”„ | In progress / partially done |
| â¬œ | Not started |
| ðŸ”’ | Blocked (dependency listed) |

---

## Sprint 1 â€” Foundation `M1` âœ…

**Goal:** Working Electron shell with dual windows, DB, IPC, and type system.

| # | Item | Status |
|---|------|--------|
| 1.1 | Electron 33 + electron-vite + TypeScript 5 strict | âœ… |
| 1.2 | Dual window: operator + output (separate BrowserWindows) | âœ… |
| 1.3 | Preload context bridges (operator.ts, output.ts) | âœ… |
| 1.4 | Shared type system (`src/shared/types/`) | âœ… |
| 1.5 | IPC channel registry (`ipc-channels.ts`) | âœ… |
| 1.6 | Zustand stores: app, bible, display, playlist | âœ… |
| 1.7 | better-sqlite3 v12 compiled for Electron 33 | âœ… |
| 1.8 | Bible DB: KJV + NIV, 31 102 verses, FTS5 index | âœ… |
| 1.9 | WebGL output renderer (no Three.js, no HTML5 video) | âœ… |
| 1.10 | Tailwind CSS 3 + design tokens in `tailwind.config.ts` | âœ… |
| 1.11 | `npm run build:bible-db` build script (uses sql.js) | âœ… |
| 1.12 | electron-builder config (`electron-builder.yml`) | âœ… |

---

## Sprint 2 â€” Core Operator Workflow `M2â€“M3` ðŸ”„

**Goal:** A working operator can run a full Sunday service â€” slides, scripture, and service order â€” without leaving the app.

### UI / Layout
| # | Item | Status |
|---|------|--------|
| 2.1 | PREP / LIVE mode switch (no state loss, <100ms) | âœ… |
| 2.2 | Broadcast control-room UI aesthetic (dark, obsidian) | âœ… |
| 2.3 | Dual monitor preview: PROGRAM (xl, 480Ã—270) + NEXT (sm) | âœ… |
| 2.4 | TransportBar: Prev / Next / Blackout / White / Logo / Clear | âœ… |
| 2.5 | Content panel with tabs: Slides Â· Scripture Â· Songs | âœ… |
| 2.6 | Slide thumbnail tray (horizontal, click to jump) | âœ… |
| 2.7 | Live state badge (LIVE Â· BLACKOUT Â· WHITE Â· LOGO Â· CLEAR) | âœ… |

### Service Order (Playlist)
| # | Item | Status |
|---|------|--------|
| 2.8 | Service order panel: compact (LIVE) + full (PREP) | âœ… |
| 2.9 | Drag-and-drop item reorder (`@dnd-kit/core`) | âœ… |
| 2.10 | Keyboard reorder: `Alt+â†‘` / `Alt+â†“` | ðŸ”„ |
| 2.11 | New / Open / Save playlist IPC handlers | âœ… |
| 2.12 | Auto-save on change (`services/autosave.ts`) | âœ… |
| 2.13 | Inline playlist rename (click-to-edit, Enter/Esc) | DONE |

### Scripture Tab
| # | Item | Status |
|---|------|--------|
| 2.14 | Single-input reference search (no phase-switching) | âœ… |
| 2.15 | Inline ghost-text book completion | âœ… |
| 2.16 | Auto-resolve book when digit typed (no mandatory Tab) | âœ… |
| 2.17 | Frontend ranking: prefix-first (John before Joshua for "Jo") | âœ… |
| 2.18 | Send to output on Enter (even without Tab) | âœ… |
| 2.19 | FTS5 full-text verse search | âœ… |
| 2.20 | Translation switch â€” live re-send of current passage | âœ… |
| 2.21 | Scripture collection: add, reorder, remove, clear | âœ… |
| 2.22 | Add All to Service (creates playlist if none exists) | âœ… |
| 2.23 | "Return to playlist" action after ad-hoc scripture send | â¬œ |

### Keyboard Shortcuts
| # | Item | Status |
|---|------|--------|
| 2.24 | Space / Enter â†’ advance | âœ… |
| 2.25 | Backspace / â† â†’ previous | âœ… |
| 2.26 | B / W / L / Esc â†’ blackout / white / logo / clear | âœ… |
| 2.27 | Ctrl+F / `/` â†’ bible search | âœ… |
| 2.28 | Ctrl+T â†’ cycle translation | âœ… |
| 2.29 | Ctrl+1â€“9 â†’ jump to item | âœ… |
| 2.30 | F11 â†’ fullscreen output | â¬œ |

---

## Sprint 3 â€” Song Library `M4` â¬œ

**Goal:** Operators can search, browse, and display song lyrics from a built-in library or imported files.

### Song Database
| # | Item | Status |
|---|------|--------|
| 3.1 | `songs` SQLite table: id, title, artist, lyrics_json, created_at | DONE |
| 3.2 | FTS5 search on title + lyrics | â¬œ |
| 3.3 | `song:*` IPC handlers: search, get, create, update, delete | DONE |

### Song Import
| # | Item | Status |
|---|------|--------|
| 3.4 | Plain-text import (title on line 1, blank-line sections) | â¬œ |
| 3.5 | OpenLyrics XML import (`.xml`) | â¬œ |
| 3.6 | CCLI SongSelect import (`.usr` / `.sng` files) | â¬œ |
| 3.7 | Duplicate detection on import | â¬œ |

### Songs Tab (SongsTab.tsx)
| # | Item | Status |
|---|------|--------|
| 3.8 | Full library search panel (left column) | DONE |
| 3.9 | Song preview with section breakdown (right column) | IN PROGRESS |
| 3.10 | Add song to service order -> auto-generates slides | DONE |
| 3.11 | Section labels: Verse 1 / Chorus / Bridge / Outro | â¬œ |

### Slide Auto-generation
| # | Item | Status |
|---|------|--------|
| 3.12 | `createSongSlides(song, theme)` â€” splits lyrics to slides | â¬œ |
| 3.13 | Configurable lines-per-slide (default: 4) | â¬œ |

---

## Sprint 4 â€” Themes + Media Library `M5` â¬œ

**Goal:** Operators can set visual themes for slides and import background images/videos.

### Theme System
| # | Item | Status |
|---|------|--------|
| 4.1 | `Theme` type: background + titleFont + bodyFont | âœ… (type only) |
| 4.2 | Built-in themes: `default-dark`, `worship-dark`, `clean-white` | â¬œ |
| 4.3 | Theme picker in content panel / slide settings | â¬œ |
| 4.4 | Theme editor: font family, size, color, shadow, alignment | â¬œ |
| 4.5 | Background types: solid color, gradient, image, video | âœ… (type only) |
| 4.6 | Per-item theme override in service order | â¬œ |

### Media Library
| # | Item | Status |
|---|------|--------|
| 4.7 | `MediaAsset` type: image / video / audio | âœ… (type only) |
| 4.8 | Media import: drag-drop or file picker | â¬œ |
| 4.9 | Thumbnail generation for images and video keyframes | â¬œ |
| 4.10 | Media panel: grid view, filter by type/tag | â¬œ |
| 4.11 | Drag media from library â†’ service order as background | â¬œ |
| 4.12 | Video loop / mute controls on active slide | â¬œ |
| 4.13 | WebGL video texture rendering in output window | â¬œ |

---

## Sprint 5 â€” Slide Editor + Presenter Tools `M6` â¬œ

**Goal:** Operators can build and edit custom slides in-app, not just auto-generated ones.

| # | Item | Status |
|---|------|--------|
| 5.1 | Slide editor canvas (WYSIWYG, 16:9) | â¬œ |
| 5.2 | Text block add / move / resize / delete | â¬œ |
| 5.3 | Font controls per text block | â¬œ |
| 5.4 | Slide duplicate, reorder within item | â¬œ |
| 5.5 | Operator notes field per slide (not shown on output) | âœ… (type only) |
| 5.6 | Presenter countdown timer overlay | â¬œ |
| 5.7 | Stage display window (confidence monitor) | â¬œ (type: `OutputRole.stage`) |
| 5.8 | Stage display: current slide + next slide + notes + clock | â¬œ |

---

## Sprint 6 â€” Display Profiles + Settings `M7` â¬œ

**Goal:** Multi-display configuration, user-customisable shortcuts, and full settings screen.

### Display Profiles
| # | Item | Status |
|---|------|--------|
| 6.1 | `DisplayProfile` + `OutputAssignment` types | âœ… (type only) |
| 6.2 | Auto-detect connected displays (`electron.screen.getAllDisplays`) | â¬œ |
| 6.3 | Assign role per display: live / stage / stream / unassigned | â¬œ |
| 6.4 | Display profile create / switch / delete | â¬œ |
| 6.5 | Output rotation support (0Â° / 90Â° / 180Â° / 270Â°) | â¬œ |
| 6.6 | Projection latency mode: quality vs low-latency | â¬œ |

### Settings Screen
| # | Item | Status |
|---|------|--------|
| 6.7 | Settings page (accessible from toolbar) | â¬œ |
| 6.8 | Keyboard shortcut remapping UI | â¬œ |
| 6.9 | Default translation picker | âœ… (stored, no UI) |
| 6.10 | Bible autocomplete delimiter: space / tab / both | â¬œ |
| 6.11 | Media store path configuration | â¬œ |
| 6.12 | Undo depth setting | â¬œ |
| 6.13 | Dark / light / system theme switch | â¬œ |

---

## Sprint 7 â€” Quality + Release `M8â€“M9` â¬œ

**Goal:** Production-ready: tested, packaged, and auto-updatable.

| # | Item | Status |
|---|------|--------|
| 7.1 | Undo system (undoDepth from settings, Ctrl+Z) | â¬œ |
| 7.2 | Store unit tests: `playlist-store`, `bible-store` | â¬œ |
| 7.3 | Integration test: scripture collection â†’ queue append | â¬œ |
| 7.4 | Electron smoke checklist (manual pre-release) | â¬œ |
| 7.5 | Packaging: macOS `.dmg`, Windows `.exe` via electron-builder | â¬œ |
| 7.6 | Code-signing (macOS notarisation, Windows Authenticode) | â¬œ |
| 7.7 | Auto-update (electron-updater + GitHub Releases) | â¬œ |
| 7.8 | Crash reporting / telemetry opt-in | â¬œ |
| 7.9 | Repo hygiene: gitignore large SQL files, lockfile policy | â¬œ |

---

## Currently Active â€” Sprint 2 Close-out

Remaining items before Sprint 3 begins:

1. **â¬œ 2.10** Keyboard reorder (`Alt+â†‘` / `Alt+â†“`) in both PREP and LIVE
2. **DONE 2.13** Inline playlist rename (click-to-edit)
3. **â¬œ 2.23** "Return to playlist" indicator after ad-hoc scripture send
4. **â¬œ 2.30** F11 fullscreen for output window
5. **â¬œ 7.2** First store tests (`playlist-store`, `bible-store`) â€” can run in parallel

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



