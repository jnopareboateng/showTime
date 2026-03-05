/**
 * build-bible-db.ts
 *
 * Builds resources/db/bible.db from the bundled SQL source files:
 *   - KJV.sql  (MySQL-syntax dump → translated to SQLite)
 *   - NIV_bible.sql (SQLite-compatible flat table)
 *
 * Uses sql.js (WebAssembly SQLite) so this script runs in plain Node.js
 * without needing the Electron-compiled better-sqlite3 binary.
 *
 * Run:  npx tsx scripts/build-bible-db.ts
 */

import initSqlJs from 'sql.js'
import { readFileSync, writeFileSync, mkdirSync, existsSync, unlinkSync, statSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = join(__dirname, '..')
const DB_PATH = join(ROOT, 'resources', 'db', 'bible.db')
const KJV_SQL_PATH = join(ROOT, 'KJV.sql')
const NIV_SQL_PATH = join(ROOT, 'NIV_bible.sql')

// sql.js Database type shorthand
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type SqlDb = InstanceType<Awaited<ReturnType<typeof initSqlJs>>['Database']>

// ─── Schema ───────────────────────────────────────────────────────────────

function createSchema(db: SqlDb): void {
  db.run(`
    CREATE TABLE IF NOT EXISTS translations (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      short_name   TEXT NOT NULL UNIQUE,
      name         TEXT NOT NULL,
      language     TEXT NOT NULL DEFAULT 'en',
      is_local     INTEGER NOT NULL DEFAULT 1,
      has_ot       INTEGER NOT NULL DEFAULT 1,
      has_nt       INTEGER NOT NULL DEFAULT 1
    )
  `)
  db.run(`
    CREATE TABLE IF NOT EXISTS books (
      id             INTEGER PRIMARY KEY,
      name           TEXT NOT NULL,
      short_name     TEXT NOT NULL,
      testament      TEXT NOT NULL,
      chapter_count  INTEGER NOT NULL,
      aliases_json   TEXT NOT NULL DEFAULT '[]'
    )
  `)
  db.run(`
    CREATE TABLE IF NOT EXISTS verses (
      id             INTEGER PRIMARY KEY AUTOINCREMENT,
      translation_id INTEGER NOT NULL,
      book_id        INTEGER NOT NULL,
      chapter        INTEGER NOT NULL,
      verse          INTEGER NOT NULL,
      text           TEXT NOT NULL,
      UNIQUE(translation_id, book_id, chapter, verse)
    )
  `)
  db.run(`CREATE INDEX IF NOT EXISTS idx_verses_lookup ON verses(translation_id, book_id, chapter, verse)`)
  db.run(`
    CREATE TABLE IF NOT EXISTS book_aliases (
      book_id  INTEGER NOT NULL,
      alias    TEXT NOT NULL,
      PRIMARY KEY (book_id, alias)
    )
  `)
  // NOTE: FTS5 is not available in sql.js by default (different WASM build).
  // We use a simple index on book_aliases for now.
  // The main app uses the better-sqlite3 version of bible.db which was built with FTS5.
  // See: we export this DB and the FTS index will be added by the Electron app on first open.
  // Actually, we'll use a workaround: create a simple table-based search for the build,
  // and add FTS rebuild note in bible-queries.ts.
  db.run(`
    CREATE TABLE IF NOT EXISTS books_aliases_search (
      alias        TEXT NOT NULL,
      matched_alias TEXT NOT NULL,
      book_id      INTEGER NOT NULL
    )
  `)
  db.run(`CREATE INDEX IF NOT EXISTS idx_alias ON books_aliases_search(alias)`)
}

// ─── Book metadata (canonical 1-66) ─────────────────────────────────────

interface BookMeta {
  id: number; name: string; shortName: string
  testament: 'OT' | 'NT'; chapterCount: number; aliases: string[]
}

const BOOKS: BookMeta[] = [
  { id:  1, name:'Genesis',         shortName:'Gen', testament:'OT', chapterCount:50,  aliases:['ge','gen','genesis'] },
  { id:  2, name:'Exodus',          shortName:'Exo', testament:'OT', chapterCount:40,  aliases:['ex','exo','exod','exodus'] },
  { id:  3, name:'Leviticus',       shortName:'Lev', testament:'OT', chapterCount:27,  aliases:['le','lev','leviticus'] },
  { id:  4, name:'Numbers',         shortName:'Num', testament:'OT', chapterCount:36,  aliases:['nu','num','numbers'] },
  { id:  5, name:'Deuteronomy',     shortName:'Deu', testament:'OT', chapterCount:34,  aliases:['de','deu','deut','deuteronomy'] },
  { id:  6, name:'Joshua',          shortName:'Jos', testament:'OT', chapterCount:24,  aliases:['jos','josh','joshua'] },
  { id:  7, name:'Judges',          shortName:'Jdg', testament:'OT', chapterCount:21,  aliases:['jdg','judg','judges'] },
  { id:  8, name:'Ruth',            shortName:'Rut', testament:'OT', chapterCount:4,   aliases:['ru','rut','ruth'] },
  { id:  9, name:'1 Samuel',        shortName:'1Sa', testament:'OT', chapterCount:31,  aliases:['1sa','1sam','1samuel','1 sam','1 samuel','i samuel','i sam'] },
  { id: 10, name:'2 Samuel',        shortName:'2Sa', testament:'OT', chapterCount:24,  aliases:['2sa','2sam','2samuel','2 sam','2 samuel','ii samuel','ii sam'] },
  { id: 11, name:'1 Kings',         shortName:'1Ki', testament:'OT', chapterCount:22,  aliases:['1ki','1kin','1kings','1 ki','1 kings','i kings'] },
  { id: 12, name:'2 Kings',         shortName:'2Ki', testament:'OT', chapterCount:25,  aliases:['2ki','2kin','2kings','2 ki','2 kings','ii kings'] },
  { id: 13, name:'1 Chronicles',    shortName:'1Ch', testament:'OT', chapterCount:29,  aliases:['1ch','1chr','1chron','1chronicles','i chronicles'] },
  { id: 14, name:'2 Chronicles',    shortName:'2Ch', testament:'OT', chapterCount:36,  aliases:['2ch','2chr','2chron','2chronicles','ii chronicles'] },
  { id: 15, name:'Ezra',            shortName:'Ezr', testament:'OT', chapterCount:10,  aliases:['ezr','ezra'] },
  { id: 16, name:'Nehemiah',        shortName:'Neh', testament:'OT', chapterCount:13,  aliases:['ne','neh','nehemiah'] },
  { id: 17, name:'Esther',          shortName:'Est', testament:'OT', chapterCount:10,  aliases:['es','est','esth','esther'] },
  { id: 18, name:'Job',             shortName:'Job', testament:'OT', chapterCount:42,  aliases:['job'] },
  { id: 19, name:'Psalms',          shortName:'Psa', testament:'OT', chapterCount:150, aliases:['ps','psa','psal','psalm','psalms'] },
  { id: 20, name:'Proverbs',        shortName:'Pro', testament:'OT', chapterCount:31,  aliases:['pr','pro','prov','proverbs'] },
  { id: 21, name:'Ecclesiastes',    shortName:'Ecc', testament:'OT', chapterCount:12,  aliases:['ec','ecc','eccl','ecclesiastes'] },
  { id: 22, name:'Song of Solomon', shortName:'Sng', testament:'OT', chapterCount:8,   aliases:['ss','sng','song','sos','song of solomon','song of songs'] },
  { id: 23, name:'Isaiah',          shortName:'Isa', testament:'OT', chapterCount:66,  aliases:['is','isa','isaiah'] },
  { id: 24, name:'Jeremiah',        shortName:'Jer', testament:'OT', chapterCount:52,  aliases:['je','jer','jeremiah'] },
  { id: 25, name:'Lamentations',    shortName:'Lam', testament:'OT', chapterCount:5,   aliases:['la','lam','lamentations'] },
  { id: 26, name:'Ezekiel',         shortName:'Eze', testament:'OT', chapterCount:48,  aliases:['eze','ezek','ezekiel'] },
  { id: 27, name:'Daniel',          shortName:'Dan', testament:'OT', chapterCount:12,  aliases:['da','dan','daniel'] },
  { id: 28, name:'Hosea',           shortName:'Hos', testament:'OT', chapterCount:14,  aliases:['ho','hos','hosea'] },
  { id: 29, name:'Joel',            shortName:'Joe', testament:'OT', chapterCount:3,   aliases:['joe','joel'] },
  { id: 30, name:'Amos',            shortName:'Amo', testament:'OT', chapterCount:9,   aliases:['am','amo','amos'] },
  { id: 31, name:'Obadiah',         shortName:'Oba', testament:'OT', chapterCount:1,   aliases:['ob','oba','obad','obadiah'] },
  { id: 32, name:'Jonah',           shortName:'Jon', testament:'OT', chapterCount:4,   aliases:['jon','jonah'] },
  { id: 33, name:'Micah',           shortName:'Mic', testament:'OT', chapterCount:7,   aliases:['mi','mic','micah'] },
  { id: 34, name:'Nahum',           shortName:'Nah', testament:'OT', chapterCount:3,   aliases:['na','nah','nahum'] },
  { id: 35, name:'Habakkuk',        shortName:'Hab', testament:'OT', chapterCount:3,   aliases:['hab','habakkuk'] },
  { id: 36, name:'Zephaniah',       shortName:'Zep', testament:'OT', chapterCount:3,   aliases:['zep','zeph','zephaniah'] },
  { id: 37, name:'Haggai',          shortName:'Hag', testament:'OT', chapterCount:2,   aliases:['hag','haggai'] },
  { id: 38, name:'Zechariah',       shortName:'Zec', testament:'OT', chapterCount:14,  aliases:['ze','zec','zech','zechariah'] },
  { id: 39, name:'Malachi',         shortName:'Mal', testament:'OT', chapterCount:4,   aliases:['mal','malachi'] },
  { id: 40, name:'Matthew',         shortName:'Mat', testament:'NT', chapterCount:28,  aliases:['mt','mat','matt','matthew'] },
  { id: 41, name:'Mark',            shortName:'Mar', testament:'NT', chapterCount:16,  aliases:['mr','mar','mark','mk'] },
  { id: 42, name:'Luke',            shortName:'Luk', testament:'NT', chapterCount:24,  aliases:['lu','luk','luke'] },
  { id: 43, name:'John',            shortName:'Joh', testament:'NT', chapterCount:21,  aliases:['jn','joh','john'] },
  { id: 44, name:'Acts',            shortName:'Act', testament:'NT', chapterCount:28,  aliases:['ac','act','acts'] },
  { id: 45, name:'Romans',          shortName:'Rom', testament:'NT', chapterCount:16,  aliases:['ro','rom','romans'] },
  { id: 46, name:'1 Corinthians',   shortName:'1Co', testament:'NT', chapterCount:16,  aliases:['1co','1cor','1corinthians','1 cor','i corinthians'] },
  { id: 47, name:'2 Corinthians',   shortName:'2Co', testament:'NT', chapterCount:13,  aliases:['2co','2cor','2corinthians','2 cor','ii corinthians'] },
  { id: 48, name:'Galatians',       shortName:'Gal', testament:'NT', chapterCount:6,   aliases:['ga','gal','galatians'] },
  { id: 49, name:'Ephesians',       shortName:'Eph', testament:'NT', chapterCount:6,   aliases:['ep','eph','ephesians'] },
  { id: 50, name:'Philippians',     shortName:'Phi', testament:'NT', chapterCount:4,   aliases:['php','phi','phil','philippians'] },
  { id: 51, name:'Colossians',      shortName:'Col', testament:'NT', chapterCount:4,   aliases:['col','colossians'] },
  { id: 52, name:'1 Thessalonians', shortName:'1Th', testament:'NT', chapterCount:5,   aliases:['1th','1thes','1thessalonians','1 thess'] },
  { id: 53, name:'2 Thessalonians', shortName:'2Th', testament:'NT', chapterCount:3,   aliases:['2th','2thes','2thessalonians','2 thess'] },
  { id: 54, name:'1 Timothy',       shortName:'1Ti', testament:'NT', chapterCount:6,   aliases:['1ti','1tim','1timothy','1 tim'] },
  { id: 55, name:'2 Timothy',       shortName:'2Ti', testament:'NT', chapterCount:4,   aliases:['2ti','2tim','2timothy','2 tim'] },
  { id: 56, name:'Titus',           shortName:'Tit', testament:'NT', chapterCount:3,   aliases:['ti','tit','titus'] },
  { id: 57, name:'Philemon',        shortName:'Phm', testament:'NT', chapterCount:1,   aliases:['phm','phlm','philemon'] },
  { id: 58, name:'Hebrews',         shortName:'Heb', testament:'NT', chapterCount:13,  aliases:['heb','hebrews'] },
  { id: 59, name:'James',           shortName:'Jas', testament:'NT', chapterCount:5,   aliases:['ja','jas','james'] },
  { id: 60, name:'1 Peter',         shortName:'1Pe', testament:'NT', chapterCount:5,   aliases:['1pe','1pet','1peter','1 pet'] },
  { id: 61, name:'2 Peter',         shortName:'2Pe', testament:'NT', chapterCount:3,   aliases:['2pe','2pet','2peter','2 pet'] },
  { id: 62, name:'1 John',          shortName:'1Jo', testament:'NT', chapterCount:5,   aliases:['1jo','1joh','1john','1 jn','i john'] },
  { id: 63, name:'2 John',          shortName:'2Jo', testament:'NT', chapterCount:1,   aliases:['2jo','2joh','2john','2 jn','ii john'] },
  { id: 64, name:'3 John',          shortName:'3Jo', testament:'NT', chapterCount:1,   aliases:['3jo','3joh','3john','3 jn','iii john'] },
  { id: 65, name:'Jude',            shortName:'Jud', testament:'NT', chapterCount:1,   aliases:['jud','jude'] },
  { id: 66, name:'Revelation',      shortName:'Rev', testament:'NT', chapterCount:22,  aliases:['re','rev','reve','revelation','revelations','revelation of john'] },
]

function seedBooks(db: SqlDb): void {
  console.log('Seeding books and aliases...')
  db.run('BEGIN')
  const bookStmt = db.prepare(`
    INSERT OR REPLACE INTO books (id, name, short_name, testament, chapter_count, aliases_json)
    VALUES (?, ?, ?, ?, ?, ?)
  `)
  const aliasStmt = db.prepare(`
    INSERT OR REPLACE INTO book_aliases (book_id, alias) VALUES (?, ?)
  `)
  const searchStmt = db.prepare(`
    INSERT INTO books_aliases_search (alias, matched_alias, book_id) VALUES (?, ?, ?)
  `)

  for (const book of BOOKS) {
    bookStmt.run([book.id, book.name, book.shortName, book.testament, book.chapterCount, JSON.stringify(book.aliases)])
    for (const alias of book.aliases) {
      aliasStmt.run([book.id, alias])
      searchStmt.run([alias, alias, book.id])
    }
  }
  bookStmt.free()
  aliasStmt.free()
  searchStmt.free()
  db.run('COMMIT')
  console.log(`  ✓ ${BOOKS.length} books, ${BOOKS.reduce((s, b) => s + b.aliases.length, 0)} aliases`)
}

// ─── KJV ─────────────────────────────────────────────────────────────────

function loadKJV(db: SqlDb): void {
  if (!existsSync(KJV_SQL_PATH)) { console.warn('  ⚠ KJV.sql not found'); return }
  console.log('Loading KJV from KJV.sql...')

  db.run(`INSERT OR IGNORE INTO translations (short_name, name, language) VALUES ('KJV', 'King James Version (1769)', 'en')`)

  const tidStmt = db.prepare(`SELECT id FROM translations WHERE short_name='KJV'`)
  tidStmt.step()
  const row = tidStmt.getAsObject() as { id: number }
  tidStmt.free()
  const tid = row.id

  const insertVerse = db.prepare(`INSERT OR IGNORE INTO verses (translation_id, book_id, chapter, verse, text) VALUES (?,?,?,?,?)`)

  const sql = readFileSync(KJV_SQL_PATH, 'utf-8')
  const lineRe = /INSERT INTO `KJV_verses`[^V]*VALUES\s*\((\d+),\s*(\d+),\s*(\d+),\s*'((?:[^'\\]|\\.|'')*?)'\s*\)/g

  let count = 0
  db.run('BEGIN')
  let m: RegExpExecArray | null
  while ((m = lineRe.exec(sql)) !== null) {
    insertVerse.run([tid, parseInt(m[1]!, 10), parseInt(m[2]!, 10), parseInt(m[3]!, 10), m[4]!.replace(/''/g, "'")])
    count++
    if (count % 5000 === 0) { db.run('COMMIT'); db.run('BEGIN') }
  }
  db.run('COMMIT')
  insertVerse.free()
  console.log(`  ✓ KJV: ${count} verses`)
}

// ─── NIV ─────────────────────────────────────────────────────────────────

function loadNIV(db: SqlDb): void {
  if (!existsSync(NIV_SQL_PATH)) { console.warn('  ⚠ NIV_bible.sql not found'); return }
  console.log('Loading NIV from NIV_bible.sql...')

  db.run(`INSERT OR IGNORE INTO translations (short_name, name, language) VALUES ('NIV', 'New International Version', 'en')`)

  const tidStmt = db.prepare(`SELECT id FROM translations WHERE short_name='NIV'`)
  tidStmt.step()
  const row = tidStmt.getAsObject() as { id: number }
  tidStmt.free()
  const tid = row.id

  const insertVerse = db.prepare(`INSERT OR IGNORE INTO verses (translation_id, book_id, chapter, verse, text) VALUES (?,?,?,?,?)`)

  const sql = readFileSync(NIV_SQL_PATH, 'utf-8')
  const rowRe = /\((\d+),'(?:[^'\\]|\\.)*',(\d+),(\d+),'((?:[^'\\]|\\.|'')*)'\)/g

  let count = 0
  db.run('BEGIN')
  let m: RegExpExecArray | null
  while ((m = rowRe.exec(sql)) !== null) {
    const text = m[4]!.replace(/''/g, "'").replace(/\\'/g, "'").replace(/\\"/g, '"')
    insertVerse.run([tid, parseInt(m[1]!, 10), parseInt(m[2]!, 10), parseInt(m[3]!, 10), text])
    count++
    if (count % 5000 === 0) { db.run('COMMIT'); db.run('BEGIN') }
  }
  db.run('COMMIT')
  insertVerse.free()
  console.log(`  ✓ NIV: ${count} verses`)
}

// ─── Main ─────────────────────────────────────────────────────────────────

async function main(): Promise<void> {
  console.log('=== ShowTime Bible DB Builder ===\n')

  const dir = join(ROOT, 'resources', 'db')
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true })
  if (existsSync(DB_PATH)) { unlinkSync(DB_PATH); console.log('Removed existing bible.db\n') }

  const SQL = await initSqlJs()
  const db = new SQL.Database()

  createSchema(db)
  seedBooks(db)
  loadKJV(db)
  loadNIV(db)

  // Write SQLite binary to disk
  console.log('Writing bible.db...')
  const data = db.export()
  writeFileSync(DB_PATH, Buffer.from(data))
  db.close()

  const size = (statSync(DB_PATH).size / (1024 * 1024)).toFixed(1)
  console.log(`\n✓ bible.db built at ${DB_PATH} (${size} MB)`)
  console.log('Note: FTS5 virtual table will be added on first Electron launch.')
}

main().catch(err => { console.error(err); process.exit(1) })
