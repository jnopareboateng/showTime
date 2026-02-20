import Database from 'better-sqlite3'
import { app } from 'electron'
import { existsSync, mkdirSync, copyFileSync } from 'fs'
import { join } from 'path'

let _db: Database.Database | null = null

/**
 * Returns the singleton better-sqlite3 instance.
 * Call initDb() at app startup before using this.
 */
export function getDb(): Database.Database {
  if (!_db) throw new Error('DB not initialised — call initDb() first')
  return _db
}

export function initDb(): void {
  const userDataPath = app.getPath('userData')
  const dbDir = join(userDataPath, 'db')

  if (!existsSync(dbDir)) mkdirSync(dbDir, { recursive: true })

  // App SQLite (lyrics, media metadata, settings, playlist index)
  const appDbPath = join(dbDir, 'showtime.db')
  const appDb = new Database(appDbPath)
  appDb.pragma('journal_mode = WAL')
  appDb.pragma('synchronous = NORMAL')
  appDb.pragma('foreign_keys = ON')
  appDb.pragma('temp_store = MEMORY')
  appDb.pragma('mmap_size = 268435456')  // 256MB mmap for FTS5

  runMigrations(appDb)
  _db = appDb

  // Copy bundled bible.db into userData on first run
  ensureBibleDb(dbDir)
}

function ensureBibleDb(dbDir: string): void {
  const destPath = join(dbDir, 'bible.db')

  if (!existsSync(destPath)) {
    const resourceDbPath = app.isPackaged
      ? join(process.resourcesPath, 'db', 'bible.db')
      : join(app.getAppPath(), 'resources', 'db', 'bible.db')

    if (!existsSync(resourceDbPath)) {
      console.warn('[DB] bible.db not found at', resourceDbPath, '— run npm run build:bible-db')
      return
    }

    copyFileSync(resourceDbPath, destPath)
    console.log('[DB] Installed bible.db to', destPath)
  }

  // Bootstrap FTS5 tables if not present (bible.db was built with sql.js which lacks FTS5 WASM).
  // better-sqlite3 in Electron supports FTS5 natively — add it here once.
  bootstrapBibleFts(destPath)
}

function bootstrapBibleFts(dbPath: string): void {
  const bibleDb = new Database(dbPath)
  bibleDb.pragma('journal_mode = WAL')

  // Check if FTS5 tables already exist
  const hasFts = (bibleDb.prepare(`
    SELECT name FROM sqlite_master WHERE type='table' AND name='verses_fts'
  `).get() as { name: string } | undefined) !== undefined

  if (hasFts) {
    bibleDb.close()
    return
  }

  console.log('[DB] Building bible FTS5 index (first launch — one-time)...')

  bibleDb.exec(`
    CREATE VIRTUAL TABLE IF NOT EXISTS verses_fts USING fts5(
      text,
      content='verses',
      content_rowid='id'
    );

    CREATE VIRTUAL TABLE IF NOT EXISTS books_aliases_fts USING fts5(
      alias,
      matched_alias UNINDEXED,
      book_id UNINDEXED
    );
  `)

  // Populate books_aliases_fts from the pre-built books_aliases_search table
  const aliases = bibleDb.prepare('SELECT book_id, alias FROM books_aliases_search').all() as
    Array<{ book_id: number; alias: string }>

  const insertAlias = bibleDb.prepare(
    'INSERT INTO books_aliases_fts (alias, matched_alias, book_id) VALUES (?, ?, ?)'
  )
  bibleDb.transaction(() => {
    for (const a of aliases) {
      insertAlias.run(a.alias, a.alias, a.book_id)
    }
  })()

  // Rebuild verses FTS5 from content table
  bibleDb.exec(`INSERT INTO verses_fts(verses_fts) VALUES('rebuild');`)

  bibleDb.close()
  console.log('[DB] Bible FTS5 index built.')
}

function runMigrations(db: Database.Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_version (
      version INTEGER NOT NULL
    );

    INSERT INTO schema_version (version)
    SELECT 0 WHERE NOT EXISTS (SELECT 1 FROM schema_version);
  `)

  const row = db.prepare('SELECT version FROM schema_version').get() as { version: number }
  let currentVersion = row.version

  const migrations: Array<{ version: number; sql: string }> = [
    {
      version: 1,
      sql: `
        -- Settings KV store
        CREATE TABLE IF NOT EXISTS settings (
          key   TEXT PRIMARY KEY,
          value TEXT NOT NULL
        );

        -- Media asset library
        CREATE TABLE IF NOT EXISTS media_assets (
          id           TEXT PRIMARY KEY,
          name         TEXT NOT NULL,
          type         TEXT NOT NULL CHECK(type IN ('image','video','audio')),
          filename     TEXT NOT NULL UNIQUE,
          mime_type    TEXT NOT NULL,
          size_bytes   INTEGER NOT NULL DEFAULT 0,
          width        INTEGER,
          height       INTEGER,
          duration_ms  INTEGER,
          tags         TEXT NOT NULL DEFAULT '[]',
          category     TEXT NOT NULL DEFAULT '',
          color_label  TEXT,
          notes        TEXT NOT NULL DEFAULT '',
          imported_at  INTEGER NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_media_type ON media_assets(type);
        CREATE INDEX IF NOT EXISTS idx_media_imported ON media_assets(imported_at DESC);

        -- FTS5 over media names/tags for instant search
        CREATE VIRTUAL TABLE IF NOT EXISTS media_fts USING fts5(
          id UNINDEXED,
          name,
          tags,
          category,
          content='media_assets',
          content_rowid='rowid'
        );

        -- Song library
        CREATE TABLE IF NOT EXISTS songs (
          id             TEXT PRIMARY KEY,
          title          TEXT NOT NULL,
          artist         TEXT NOT NULL DEFAULT '',
          ccli_number    TEXT NOT NULL DEFAULT '',
          copyright      TEXT NOT NULL DEFAULT '',
          import_source  TEXT NOT NULL DEFAULT 'manual',
          data           TEXT NOT NULL,  -- JSON serialised Song
          created_at     INTEGER NOT NULL,
          updated_at     INTEGER NOT NULL
        );

        CREATE VIRTUAL TABLE IF NOT EXISTS songs_fts USING fts5(
          id UNINDEXED,
          title,
          artist,
          content='songs',
          content_rowid='rowid'
        );

        -- Display profiles
        CREATE TABLE IF NOT EXISTS display_profiles (
          id          TEXT PRIMARY KEY,
          name        TEXT NOT NULL,
          data        TEXT NOT NULL,  -- JSON serialised DisplayProfile
          created_at  INTEGER NOT NULL
        );

        -- Event log (for post-event review)
        CREATE TABLE IF NOT EXISTS event_log (
          id         INTEGER PRIMARY KEY AUTOINCREMENT,
          ts         INTEGER NOT NULL,
          event_type TEXT NOT NULL,
          payload    TEXT
        );

        CREATE INDEX IF NOT EXISTS idx_event_log_ts ON event_log(ts DESC);
      `,
    },
  ]

  const updateVersion = db.prepare('UPDATE schema_version SET version = ?')

  for (const migration of migrations) {
    if (migration.version > currentVersion) {
      db.transaction(() => {
        db.exec(migration.sql)
        updateVersion.run(migration.version)
      })()
      currentVersion = migration.version
      console.log(`[DB] Applied migration v${migration.version}`)
    }
  }
}

export function closeDb(): void {
  if (_db) {
    _db.close()
    _db = null
  }
}
