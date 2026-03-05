# ShowTime Lyrics Community Import Spec

## Objective
Ship a consent-gated lyrics community import pipeline using Crawl4AI, with local-only storage and operator review before save.

## Scope Delivered
- Song library IPC contract for list/get/save/delete plus community search/fetch/save.
- Crawl4AI subprocess bridge from Electron main process to Python runner.
- Consent enforcement using `settings.communityImportConsent` before network crawling.
- Songs tab UX for local search, community search, review, edit, and save-to-library.
- Save flow that builds slide chunks from imported lyrics for immediate service use.

## Security and Legal Controls
- Community import disabled by default.
- Explicit user consent required prior to community crawl calls.
- Imported lyrics are saved only in local SQLite (`songs` table).
- No server caching added.

## Data Contracts
- `CommunityLyricsCandidate`: `id`, `title`, `url`, `snippet`, `source`.
- `CommunityLyricsDraft`: `title`, `artist`, `lyrics`, `sourceUrl`.
- `CommunitySearchResponse`: `{ ok, candidates, error? }`.
- `CommunityFetchResponse`: `{ ok, draft, error? }`.
