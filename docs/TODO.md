# ShowTime TODO

## Queue and Ordering
- [ ] Validate queue drag-and-drop behavior end-to-end in Electron runtime.
- [ ] Validate keyboard reorder (`Alt+Up` / `Alt+Down`) in PREP and LIVE modes.
- [ ] Add visual insertion marker during drag (if current feedback is still weak).

## Scripture Workflow
- [ ] Validate scripture collection flow: add, reorder, remove, clear.
- [ ] Validate "Add All to Service" with and without an existing playlist.
- [ ] Add explicit "Send Collection First Item" quick action (optional enhancement).

## LIVE Input Safety
- [ ] Confirm space/backspace/editing works in scripture input in LIVE mode.
- [ ] Confirm global shortcuts still work outside text inputs.

## UI Clarity
- [ ] Confirm single LIVE indicator is visible (no duplicate badges).
- [ ] Confirm Program pane always matches actual live output.
- [ ] Confirm Preview pane shows the queued next slide.

## Playlist Naming
- [ ] Validate inline rename: click-to-edit, Enter commit, Esc cancel, blur commit.
- [ ] Add uniqueness helper (optional): auto-suggest service date when empty.

## Quality and Testing
- [ ] Add first high-signal store tests (`playlist-store`, `bible-store`).
- [ ] Add one integration test for scripture collection -> queue append order.
- [ ] Add Electron smoke checklist doc for manual pre-release validation.

## Release Hygiene
- [ ] Decide fate of large local data files (`KJV.sql`, `NIV_bible.sql`, `ShowTime_PRD_v0.2.docx`) for repo policy.
- [ ] Keep `.gitignore` strict for local tooling artifacts (`.playwright*`, `.claude`, lockfile policy).
