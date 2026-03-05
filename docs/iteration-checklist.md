# ShowTime Iteration Checklist (from PRD v0.2)

## Current Focus
- Keep state when switching PREP/LIVE (`2.1`): no context loss, <100ms transition.
- Bible shorthand + translation flow (`2.3.1`, `3.1 Step 3`, `3.3 Phase 3`): quick send, translation cycling, preview updates.
- Playlist/service flow (`2.3.4`): reorderability and clear item behavior in live.
- Operator clarity (`2.2`, `3.3 Phase 1`): explicit naming and unambiguous Live vs Preview surfaces.

## Requirements Pulled From PRD
- Mode switch must never lose state (`2.1`).
- Bible translation switch should update preview/output path without re-entry friction (`3.1 Step 3` says preview updates).
- Playlist items must be reorderable via drag-and-drop (`2.3.4`).
- Live Bible lookup must preserve current playlist position while sending scripture (`3.3 Phase 3`).
- Output destinations and labels should reduce operator confusion (`2.2`).

## Implemented This Iteration
- Persisted bottom content tab across PREP/LIVE mode switches.
- Added drag-and-drop reorder for service order items.
- Added auto-resend for resolved reference when translation changes.
- Added live slide state so Program pane reflects actual live output, even when sent outside playlist.
- Updated monitor labels to `Live Output` and `Preview (Next)`.
- Fixed overlay re-send to send a proper slide payload.
- Enabled `Add to Service` to auto-create a playlist when none exists.

## Next Iteration Candidates
- Keyboard reorder support (`Alt+Up` / `Alt+Down`) to match PRD `2.3.4`.
- Add explicit "Return to playlist" action after ad-hoc scripture send (`3.3 Phase 3`).
- Add/finish dedicated display profile UI and test-pattern flow (`3.2`).
- Clarify on-screen indicator when live output source is "playlist" vs "ad-hoc scripture".
