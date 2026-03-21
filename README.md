# ShowTime

Keyboard-first presentation and projection software for live events.

## Quick Start

1. Install Node 22 and Yarn.
2. Install dependencies:
   - `yarn install`
3. Build Bible DB:
   - `yarn build:bible-db`
4. Run app:
   - `yarn dev`

## Bible Versions Import

The DB builder supports optional extra translations from:
- `resources/bible-imports/manifest.json`

Supported source types:
- `sqlite`
- `jsonl`
- `bible-eng-db`
- `xml-bible` (for files like `EnglishNKJBible.xml`)

See:
- `docs/bible-versions.md`
- `resources/bible-imports/manifest.example.json`

## Checks

- `yarn typecheck`
- `yarn test`
