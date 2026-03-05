# ShowTime Fast-Track Plan

## Active Workstreams
- `feature/lyrics-crawl4ai-backend`
  - IPC channels and preload API for songs/community import.
  - Main-process handlers and DB query layer.
  - Crawl4AI subprocess bridge.
- `feature/lyrics-community-ui`
  - Songs tab: consent gate, community search, fetch preview, editable lyrics, save.
  - Add imported/local songs into service order.
- `chore/lyrics-tests-docs-memory`
  - Tests for response schema parsing and lyrics chunking utilities.
  - Spec + implementation docs + memory updates.

## Merge Order
1. Backend
2. UI
3. Tests/docs/memory

## Validation Gates
- `yarn typecheck`
- `yarn lint`
- `yarn test`
- Manual smoke: Songs tab community search/fetch/save and add-to-service.
