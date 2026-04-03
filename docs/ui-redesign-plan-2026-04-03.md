# UI Redesign Plan - 2026-04-03

## Objective

Convert the current prototype shell into a coherent operator-first product surface without breaking the live/runtime flows already added.

## Visual Thesis

Industrial editorial control room: fewer boxes, stronger hierarchy, denser information where needed, and one calm but unmistakable visual direction.

## Design Thesis

- One dominant workspace, not four equal regions.
- Typography should do more of the hierarchy work than borders and fills.
- The shell should feel deliberate and tool-like, not "dark mode dashboard."
- Each mode tab should have a distinct workspace composition instead of a shared generic content bin.

## Iteration Plan

### Phase 1 - Shell Unification

| Goal | Actions |
|---|---|
| Establish one system | Replace remaining ad hoc chrome with shared primitives and shell tokens. |
| Clarify hierarchy | Recompose top bar, monitor section, and workbench boundary so the primary operator path is obvious. |
| Reduce noise | Remove unnecessary border treatments, normalize radii, and simplify inactive states. |

### Phase 2 - Workspace-Specific Layouts

| Workspace | Required move |
|---|---|
| Slides | Make it feel like a real slide browser/editor, not a generic thumbnail wall. |
| Scripture | Treat chapter navigation and live reference state as the dominant interaction. |
| Songs | Separate library, drafting, and add-to-service into clearer steps with stronger visual hierarchy. |
| Media | Make image preview and send/add actions the core interaction, with future space for video/audio. |

### Phase 3 - State Legibility

| State | Needed treatment |
|---|---|
| Selected | Clear local focus treatment |
| Prepared | Distinct non-live readiness treatment |
| Live | Stronger visible lock and monitor linkage |
| Queued next | Explicit operator preview language and appearance |

### Phase 4 - Motion and Responsiveness

| Goal | Actions |
|---|---|
| Presence | Add restrained transitions for tab/workspace changes and live state shifts. |
| Responsiveness | Validate the shell at realistic operator resolutions instead of only default desktop sizing. |
| Confidence | Improve transition feedback when sending content live or changing workspaces. |

## Immediate Next Steps

| Order | Task | Why |
|---|---|---|
| 1 | Redesign the operator shell frame and top transport/workspace bar | Highest leverage; fixes the whole app's first impression |
| 2 | Redesign the monitor band so preview/program/queue state reads cleanly | Core operator cognition path |
| 3 | Redesign the lower workbench container and tab system | Current bottom half is too generic |
| 4 | Rebuild Scripture workspace composition around chapter navigation and live verse state | Most operator-critical content flow |
| 5 | Rebuild Songs workspace into a proper library/import/authoring flow with stronger composition | Needed for EasyWorship-like usability |
| 6 | Tighten Media workspace for image-first use, then layer video/audio later | Keeps media path coherent instead of fragmented |

## QA Plan For Next Iteration

| Check | Evidence required |
|---|---|
| Primary hierarchy is obvious in one glance | Before/after screenshot comparison |
| Tab workspaces feel distinct | One screenshot per workspace |
| Live vs prepared vs selected is unambiguous | State screenshots plus manual operator validation |
| Projection settings remain usable | Functional check after redesign |
| Media import/add-to-service still works | Manual functional pass with saved screenshot |

## Non-Goals For The Next Pass

| Non-goal | Reason |
|---|---|
| Full video/audio feature completion | Image-first path must be made solid first |
| Deep editor framework migration | Current lightweight editor is enough for iteration planning |
| Broad backend refactor | The next move is product-surface coherence, not infrastructure churn |
