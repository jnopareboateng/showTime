/**
 * Build resources/db/bible.db from:
 * 1. Bundled SQL dumps (KJV + NIV)
 * 2. Optional community translation packs declared in:
 *    resources/bible-imports/manifest.json
 *
 * Run: yarn build:bible-db
 */

import initSqlJs from 'sql.js'
import {
  existsSync,
  mkdirSync,
  readFileSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from 'fs'
import { dirname, isAbsolute, join } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = join(__dirname, '..')
const DB_PATH = join(ROOT, 'resources', 'db', 'bible.db')
const KJV_SQL_PATH = join(ROOT, 'KJV.sql')
const NIV_SQL_PATH = join(ROOT, 'NIV_bible.sql')
const COMMUNITY_IMPORT_DIR = join(ROOT, 'resources', 'bible-imports')
const COMMUNITY_MANIFEST_PATH = join(COMMUNITY_IMPORT_DIR, 'manifest.json')

type SqlModule = Awaited<ReturnType<typeof initSqlJs>>
type SqlDb = InstanceType<SqlModule['Database']>

interface BookMeta {
  id: number
  name: string
  shortName: string
  testament: 'OT' | 'NT'
  chapterCount: number
  aliases: string[]
}

interface VerseRecord {
  bookId: number
  chapter: number
  verse: number
  text: string
}

interface TranslationImportStats {
  importedRows: number
  hasOT: boolean
  hasNT: boolean
}

interface CommunityTranslationManifestEntry {
  shortName: string
  name: string
  sourceType: 'jsonl' | 'sqlite' | 'bible-eng-db' | 'xml-bible'
  path: string
  query?: string
  translationId?: string
  language?: string
  isLocal?: boolean
}

interface CommunityTranslationManifest {
  translations: CommunityTranslationManifestEntry[]
}

function readUtf8(path: string): string {
  return readFileSync(path, 'utf-8').replace(/^\uFEFF/, '')
}

const BOOKS: BookMeta[] = [
  { id: 1, name: 'Genesis', shortName: 'Gen', testament: 'OT', chapterCount: 50, aliases: ['ge', 'gen', 'genesis'] },
  { id: 2, name: 'Exodus', shortName: 'Exo', testament: 'OT', chapterCount: 40, aliases: ['ex', 'exo', 'exod', 'exodus'] },
  { id: 3, name: 'Leviticus', shortName: 'Lev', testament: 'OT', chapterCount: 27, aliases: ['le', 'lev', 'leviticus'] },
  { id: 4, name: 'Numbers', shortName: 'Num', testament: 'OT', chapterCount: 36, aliases: ['nu', 'num', 'numbers'] },
  { id: 5, name: 'Deuteronomy', shortName: 'Deu', testament: 'OT', chapterCount: 34, aliases: ['de', 'deu', 'deut', 'deuteronomy'] },
  { id: 6, name: 'Joshua', shortName: 'Jos', testament: 'OT', chapterCount: 24, aliases: ['jos', 'josh', 'joshua'] },
  { id: 7, name: 'Judges', shortName: 'Jdg', testament: 'OT', chapterCount: 21, aliases: ['jdg', 'judg', 'judges'] },
  { id: 8, name: 'Ruth', shortName: 'Rut', testament: 'OT', chapterCount: 4, aliases: ['ru', 'rut', 'ruth'] },
  { id: 9, name: '1 Samuel', shortName: '1Sa', testament: 'OT', chapterCount: 31, aliases: ['1sa', '1sam', '1samuel', '1 sam', '1 samuel', 'i samuel', 'i sam'] },
  { id: 10, name: '2 Samuel', shortName: '2Sa', testament: 'OT', chapterCount: 24, aliases: ['2sa', '2sam', '2samuel', '2 sam', '2 samuel', 'ii samuel', 'ii sam'] },
  { id: 11, name: '1 Kings', shortName: '1Ki', testament: 'OT', chapterCount: 22, aliases: ['1ki', '1kin', '1kings', '1 ki', '1 kings', 'i kings'] },
  { id: 12, name: '2 Kings', shortName: '2Ki', testament: 'OT', chapterCount: 25, aliases: ['2ki', '2kin', '2kings', '2 ki', '2 kings', 'ii kings'] },
  { id: 13, name: '1 Chronicles', shortName: '1Ch', testament: 'OT', chapterCount: 29, aliases: ['1ch', '1chr', '1chron', '1chronicles', 'i chronicles'] },
  { id: 14, name: '2 Chronicles', shortName: '2Ch', testament: 'OT', chapterCount: 36, aliases: ['2ch', '2chr', '2chron', '2chronicles', 'ii chronicles'] },
  { id: 15, name: 'Ezra', shortName: 'Ezr', testament: 'OT', chapterCount: 10, aliases: ['ezr', 'ezra'] },
  { id: 16, name: 'Nehemiah', shortName: 'Neh', testament: 'OT', chapterCount: 13, aliases: ['ne', 'neh', 'nehemiah'] },
  { id: 17, name: 'Esther', shortName: 'Est', testament: 'OT', chapterCount: 10, aliases: ['es', 'est', 'esth', 'esther'] },
  { id: 18, name: 'Job', shortName: 'Job', testament: 'OT', chapterCount: 42, aliases: ['job'] },
  { id: 19, name: 'Psalms', shortName: 'Psa', testament: 'OT', chapterCount: 150, aliases: ['ps', 'psa', 'psal', 'psalm', 'psalms'] },
  { id: 20, name: 'Proverbs', shortName: 'Pro', testament: 'OT', chapterCount: 31, aliases: ['pr', 'pro', 'prov', 'proverbs'] },
  { id: 21, name: 'Ecclesiastes', shortName: 'Ecc', testament: 'OT', chapterCount: 12, aliases: ['ec', 'ecc', 'eccl', 'ecclesiastes'] },
  { id: 22, name: 'Song of Solomon', shortName: 'Sng', testament: 'OT', chapterCount: 8, aliases: ['ss', 'sng', 'song', 'sos', 'song of solomon', 'song of songs'] },
  { id: 23, name: 'Isaiah', shortName: 'Isa', testament: 'OT', chapterCount: 66, aliases: ['is', 'isa', 'isaiah'] },
  { id: 24, name: 'Jeremiah', shortName: 'Jer', testament: 'OT', chapterCount: 52, aliases: ['je', 'jer', 'jeremiah'] },
  { id: 25, name: 'Lamentations', shortName: 'Lam', testament: 'OT', chapterCount: 5, aliases: ['la', 'lam', 'lamentations'] },
  { id: 26, name: 'Ezekiel', shortName: 'Eze', testament: 'OT', chapterCount: 48, aliases: ['eze', 'ezek', 'ezekiel'] },
  { id: 27, name: 'Daniel', shortName: 'Dan', testament: 'OT', chapterCount: 12, aliases: ['da', 'dan', 'daniel'] },
  { id: 28, name: 'Hosea', shortName: 'Hos', testament: 'OT', chapterCount: 14, aliases: ['ho', 'hos', 'hosea'] },
  { id: 29, name: 'Joel', shortName: 'Joe', testament: 'OT', chapterCount: 3, aliases: ['joe', 'joel'] },
  { id: 30, name: 'Amos', shortName: 'Amo', testament: 'OT', chapterCount: 9, aliases: ['am', 'amo', 'amos'] },
  { id: 31, name: 'Obadiah', shortName: 'Oba', testament: 'OT', chapterCount: 1, aliases: ['ob', 'oba', 'obad', 'obadiah'] },
  { id: 32, name: 'Jonah', shortName: 'Jon', testament: 'OT', chapterCount: 4, aliases: ['jon', 'jonah'] },
  { id: 33, name: 'Micah', shortName: 'Mic', testament: 'OT', chapterCount: 7, aliases: ['mi', 'mic', 'micah'] },
  { id: 34, name: 'Nahum', shortName: 'Nah', testament: 'OT', chapterCount: 3, aliases: ['na', 'nah', 'nahum'] },
  { id: 35, name: 'Habakkuk', shortName: 'Hab', testament: 'OT', chapterCount: 3, aliases: ['hab', 'habakkuk'] },
  { id: 36, name: 'Zephaniah', shortName: 'Zep', testament: 'OT', chapterCount: 3, aliases: ['zep', 'zeph', 'zephaniah'] },
  { id: 37, name: 'Haggai', shortName: 'Hag', testament: 'OT', chapterCount: 2, aliases: ['hag', 'haggai'] },
  { id: 38, name: 'Zechariah', shortName: 'Zec', testament: 'OT', chapterCount: 14, aliases: ['ze', 'zec', 'zech', 'zechariah'] },
  { id: 39, name: 'Malachi', shortName: 'Mal', testament: 'OT', chapterCount: 4, aliases: ['mal', 'malachi'] },
  { id: 40, name: 'Matthew', shortName: 'Mat', testament: 'NT', chapterCount: 28, aliases: ['mt', 'mat', 'matt', 'matthew'] },
  { id: 41, name: 'Mark', shortName: 'Mar', testament: 'NT', chapterCount: 16, aliases: ['mr', 'mar', 'mark', 'mk'] },
  { id: 42, name: 'Luke', shortName: 'Luk', testament: 'NT', chapterCount: 24, aliases: ['lu', 'luk', 'luke'] },
  { id: 43, name: 'John', shortName: 'Joh', testament: 'NT', chapterCount: 21, aliases: ['jn', 'joh', 'john'] },
  { id: 44, name: 'Acts', shortName: 'Act', testament: 'NT', chapterCount: 28, aliases: ['ac', 'act', 'acts'] },
  { id: 45, name: 'Romans', shortName: 'Rom', testament: 'NT', chapterCount: 16, aliases: ['ro', 'rom', 'romans'] },
  { id: 46, name: '1 Corinthians', shortName: '1Co', testament: 'NT', chapterCount: 16, aliases: ['1co', '1cor', '1corinthians', '1 cor', 'i corinthians'] },
  { id: 47, name: '2 Corinthians', shortName: '2Co', testament: 'NT', chapterCount: 13, aliases: ['2co', '2cor', '2corinthians', '2 cor', 'ii corinthians'] },
  { id: 48, name: 'Galatians', shortName: 'Gal', testament: 'NT', chapterCount: 6, aliases: ['ga', 'gal', 'galatians'] },
  { id: 49, name: 'Ephesians', shortName: 'Eph', testament: 'NT', chapterCount: 6, aliases: ['ep', 'eph', 'ephesians'] },
  { id: 50, name: 'Philippians', shortName: 'Phi', testament: 'NT', chapterCount: 4, aliases: ['php', 'phi', 'phil', 'philippians'] },
  { id: 51, name: 'Colossians', shortName: 'Col', testament: 'NT', chapterCount: 4, aliases: ['col', 'colossians'] },
  { id: 52, name: '1 Thessalonians', shortName: '1Th', testament: 'NT', chapterCount: 5, aliases: ['1th', '1thes', '1thessalonians', '1 thess'] },
  { id: 53, name: '2 Thessalonians', shortName: '2Th', testament: 'NT', chapterCount: 3, aliases: ['2th', '2thes', '2thessalonians', '2 thess'] },
  { id: 54, name: '1 Timothy', shortName: '1Ti', testament: 'NT', chapterCount: 6, aliases: ['1ti', '1tim', '1timothy', '1 tim'] },
  { id: 55, name: '2 Timothy', shortName: '2Ti', testament: 'NT', chapterCount: 4, aliases: ['2ti', '2tim', '2timothy', '2 tim'] },
  { id: 56, name: 'Titus', shortName: 'Tit', testament: 'NT', chapterCount: 3, aliases: ['ti', 'tit', 'titus'] },
  { id: 57, name: 'Philemon', shortName: 'Phm', testament: 'NT', chapterCount: 1, aliases: ['phm', 'phlm', 'philemon'] },
  { id: 58, name: 'Hebrews', shortName: 'Heb', testament: 'NT', chapterCount: 13, aliases: ['heb', 'hebrews'] },
  { id: 59, name: 'James', shortName: 'Jas', testament: 'NT', chapterCount: 5, aliases: ['ja', 'jas', 'james'] },
  { id: 60, name: '1 Peter', shortName: '1Pe', testament: 'NT', chapterCount: 5, aliases: ['1pe', '1pet', '1peter', '1 pet'] },
  { id: 61, name: '2 Peter', shortName: '2Pe', testament: 'NT', chapterCount: 3, aliases: ['2pe', '2pet', '2peter', '2 pet'] },
  { id: 62, name: '1 John', shortName: '1Jo', testament: 'NT', chapterCount: 5, aliases: ['1jo', '1joh', '1john', '1 jn', 'i john'] },
  { id: 63, name: '2 John', shortName: '2Jo', testament: 'NT', chapterCount: 1, aliases: ['2jo', '2joh', '2john', '2 jn', 'ii john'] },
  { id: 64, name: '3 John', shortName: '3Jo', testament: 'NT', chapterCount: 1, aliases: ['3jo', '3joh', '3john', '3 jn', 'iii john'] },
  { id: 65, name: 'Jude', shortName: 'Jud', testament: 'NT', chapterCount: 1, aliases: ['jud', 'jude'] },
  { id: 66, name: 'Revelation', shortName: 'Rev', testament: 'NT', chapterCount: 22, aliases: ['re', 'rev', 'reve', 'revelation', 'revelations', 'revelation of john'] },
]

const BOOK_ALIAS_TO_ID = buildBookAliasMap(BOOKS)

function buildBookAliasMap(books: BookMeta[]): Map<string, number> {
  const map = new Map<string, number>()
  for (const book of books) {
    const keys = new Set<string>([
      String(book.id),
      book.name,
      book.shortName,
      ...book.aliases,
    ])
    for (const key of keys) {
      map.set(normalizeAlias(key), book.id)
    }
  }
  return map
}

function normalizeAlias(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '')
}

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
  db.run('CREATE INDEX IF NOT EXISTS idx_verses_lookup ON verses(translation_id, book_id, chapter, verse)')

  db.run(`
    CREATE TABLE IF NOT EXISTS book_aliases (
      book_id  INTEGER NOT NULL,
      alias    TEXT NOT NULL,
      PRIMARY KEY (book_id, alias)
    )
  `)

  // sql.js build does not include FTS5. The Electron runtime builds FTS5 on first launch.
  db.run(`
    CREATE TABLE IF NOT EXISTS books_aliases_search (
      alias         TEXT NOT NULL,
      matched_alias TEXT NOT NULL,
      book_id       INTEGER NOT NULL
    )
  `)
  db.run('CREATE INDEX IF NOT EXISTS idx_alias ON books_aliases_search(alias)')
}

function seedBooks(db: SqlDb): void {
  console.log('Seeding books and aliases...')
  db.run('BEGIN')

  const insertBook = db.prepare(`
    INSERT OR REPLACE INTO books (id, name, short_name, testament, chapter_count, aliases_json)
    VALUES (?, ?, ?, ?, ?, ?)
  `)
  const insertAlias = db.prepare('INSERT OR REPLACE INTO book_aliases (book_id, alias) VALUES (?, ?)')
  const insertSearchAlias = db.prepare(
    'INSERT INTO books_aliases_search (alias, matched_alias, book_id) VALUES (?, ?, ?)',
  )

  for (const book of BOOKS) {
    insertBook.run([
      book.id,
      book.name,
      book.shortName,
      book.testament,
      book.chapterCount,
      JSON.stringify(book.aliases),
    ])
    for (const alias of book.aliases) {
      insertAlias.run([book.id, alias])
      insertSearchAlias.run([alias, alias, book.id])
    }
  }

  insertBook.free()
  insertAlias.free()
  insertSearchAlias.free()
  db.run('COMMIT')

  const aliasCount = BOOKS.reduce((sum, b) => sum + b.aliases.length, 0)
  console.log(`  OK ${BOOKS.length} books, ${aliasCount} aliases`)
}

function upsertTranslation(db: SqlDb, args: {
  shortName: string
  name: string
  language?: string
  isLocal?: boolean
  hasOT?: boolean
  hasNT?: boolean
}): number {
  const shortName = args.shortName.trim().toUpperCase()
  db.run(
    `
      INSERT OR IGNORE INTO translations (short_name, name, language, is_local, has_ot, has_nt)
      VALUES (?, ?, ?, ?, ?, ?)
    `,
    [
      shortName,
      args.name.trim(),
      (args.language ?? 'en').trim(),
      args.isLocal === false ? 0 : 1,
      args.hasOT === false ? 0 : 1,
      args.hasNT === false ? 0 : 1,
    ],
  )

  const stmt = db.prepare('SELECT id FROM translations WHERE short_name = ?')
  stmt.bind([shortName])
  if (!stmt.step()) {
    stmt.free()
    throw new Error(`Failed to resolve translation id for ${shortName}`)
  }
  const row = stmt.getAsObject() as { id: number }
  stmt.free()
  return row.id
}

function updateTranslationCoverage(db: SqlDb, translationId: number, hasOT: boolean, hasNT: boolean): void {
  db.run(
    'UPDATE translations SET has_ot = ?, has_nt = ? WHERE id = ?',
    [hasOT ? 1 : 0, hasNT ? 1 : 0, translationId],
  )
}

function insertVerses(db: SqlDb, translationId: number, records: Iterable<VerseRecord>): TranslationImportStats {
  const insertVerse = db.prepare(
    'INSERT OR IGNORE INTO verses (translation_id, book_id, chapter, verse, text) VALUES (?, ?, ?, ?, ?)',
  )

  let importedRows = 0
  let hasOT = false
  let hasNT = false

  db.run('BEGIN')
  for (const record of records) {
    insertVerse.run([
      translationId,
      record.bookId,
      record.chapter,
      record.verse,
      record.text,
    ])
    importedRows += 1
    if (record.bookId <= 39) hasOT = true
    if (record.bookId >= 40) hasNT = true
    if (importedRows % 5000 === 0) {
      db.run('COMMIT')
      db.run('BEGIN')
    }
  }
  db.run('COMMIT')
  insertVerse.free()

  return { importedRows, hasOT, hasNT }
}

function parseKjvVerses(sql: string): VerseRecord[] {
  const verses: VerseRecord[] = []
  const lineRe = /INSERT INTO `KJV_verses`[^V]*VALUES\s*\((\d+),\s*(\d+),\s*(\d+),\s*'((?:[^'\\]|\\.|'')*?)'\s*\)/g

  let match: RegExpExecArray | null
  while ((match = lineRe.exec(sql)) !== null) {
    verses.push({
      bookId: parseInt(match[1] ?? '', 10),
      chapter: parseInt(match[2] ?? '', 10),
      verse: parseInt(match[3] ?? '', 10),
      text: (match[4] ?? '').replace(/''/g, "'"),
    })
  }
  return verses
}

function parseNivVerses(sql: string): VerseRecord[] {
  const verses: VerseRecord[] = []
  const rowRe = /\((\d+),'(?:[^'\\]|\\.)*',(\d+),(\d+),'((?:[^'\\]|\\.|'')*)'\)/g

  let match: RegExpExecArray | null
  while ((match = rowRe.exec(sql)) !== null) {
    verses.push({
      bookId: parseInt(match[1] ?? '', 10),
      chapter: parseInt(match[2] ?? '', 10),
      verse: parseInt(match[3] ?? '', 10),
      text: (match[4] ?? '')
        .replace(/''/g, "'")
        .replace(/\\'/g, "'")
        .replace(/\\"/g, '"'),
    })
  }
  return verses
}

function loadKJV(db: SqlDb): void {
  if (!existsSync(KJV_SQL_PATH)) {
    console.warn('  WARN KJV.sql not found')
    return
  }

  console.log('Loading KJV from KJV.sql...')
  const translationId = upsertTranslation(db, {
    shortName: 'KJV',
    name: 'King James Version (1769)',
    language: 'en',
    isLocal: true,
  })
  const verses = parseKjvVerses(readUtf8(KJV_SQL_PATH))
  const stats = insertVerses(db, translationId, verses)
  updateTranslationCoverage(db, translationId, stats.hasOT, stats.hasNT)
  console.log(`  OK KJV: ${stats.importedRows} verses`)
}

function loadNIV(db: SqlDb): void {
  if (!existsSync(NIV_SQL_PATH)) {
    console.warn('  WARN NIV_bible.sql not found')
    return
  }

  console.log('Loading NIV from NIV_bible.sql...')
  const translationId = upsertTranslation(db, {
    shortName: 'NIV',
    name: 'New International Version',
    language: 'en',
    isLocal: true,
  })
  const verses = parseNivVerses(readUtf8(NIV_SQL_PATH))
  const stats = insertVerses(db, translationId, verses)
  updateTranslationCoverage(db, translationId, stats.hasOT, stats.hasNT)
  console.log(`  OK NIV: ${stats.importedRows} verses`)
}

function resolveBookId(value: unknown): number | null {
  if (typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 66) {
    return value
  }
  if (typeof value === 'string') {
    const raw = value.trim()
    if (!raw) return null
    if (/^\d+$/.test(raw)) {
      const n = parseInt(raw, 10)
      if (n >= 1 && n <= 66) return n
    }
    return BOOK_ALIAS_TO_ID.get(normalizeAlias(raw)) ?? null
  }
  return null
}

function toVerseRecord(source: Record<string, unknown>): VerseRecord | null {
  const rawBook = source.bookId ?? source.book_id ?? source.book ?? source.bookName
  const rawChapter = source.chapter
  const rawVerse = source.verse
  const rawText = source.text

  const bookId = resolveBookId(rawBook)
  const chapter = typeof rawChapter === 'number'
    ? rawChapter
    : typeof rawChapter === 'string'
      ? parseInt(rawChapter, 10)
      : NaN
  const verse = typeof rawVerse === 'number'
    ? rawVerse
    : typeof rawVerse === 'string'
      ? parseInt(rawVerse, 10)
      : NaN
  const text = typeof rawText === 'string' ? rawText.trim() : ''

  if (!bookId) return null
  if (!Number.isInteger(chapter) || chapter <= 0) return null
  if (!Number.isInteger(verse) || verse <= 0) return null
  if (!text) return null

  return { bookId, chapter, verse, text }
}

function parseCommunityJsonl(filePath: string): VerseRecord[] {
  const lines = readUtf8(filePath).split(/\r?\n/)
  const verses: VerseRecord[] = []

  for (const rawLine of lines) {
    const line = rawLine.trim()
    if (!line || line.startsWith('#')) continue
    let json: unknown
    try {
      json = JSON.parse(line)
    } catch {
      continue
    }
    if (!json || typeof json !== 'object') continue

    const verse = toVerseRecord(json as Record<string, unknown>)
    if (verse) verses.push(verse)
  }

  return verses
}

function parseCommunitySqlite(SQL: SqlModule, filePath: string, query: string): VerseRecord[] {
  const sourceDb = new SQL.Database(readFileSync(filePath))
  const stmt = sourceDb.prepare(query)
  const verses: VerseRecord[] = []

  while (stmt.step()) {
    const row = stmt.getAsObject() as Record<string, unknown>
    const verse = toVerseRecord(row)
    if (verse) verses.push(verse)
  }

  stmt.free()
  sourceDb.close()
  return verses
}

function flattenVerseContent(value: unknown): string {
  if (typeof value === 'string') return value
  if (Array.isArray(value)) {
    return value
      .map(flattenVerseContent)
      .filter(Boolean)
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim()
  }
  if (!value || typeof value !== 'object') return ''
  const obj = value as Record<string, unknown>
  if (obj.lineBreak === true) return ' '
  if (typeof obj.text === 'string') return obj.text
  if ('content' in obj) return flattenVerseContent(obj.content)
  return ''
}

function parseBibleEngDb(SQL: SqlModule, filePath: string, translationId: string): VerseRecord[] {
  const sourceDb = new SQL.Database(readFileSync(filePath))
  const stmt = sourceDb.prepare(`
    SELECT b."order" AS bookOrder, c.number AS chapterNumber, c.json AS chapterJson
    FROM Chapter c
    JOIN Book b ON b.id = c.bookId AND b.translationId = c.translationId
    WHERE c.translationId = ?
    ORDER BY b."order", c.number
  `)
  stmt.bind([translationId])

  const verses: VerseRecord[] = []
  while (stmt.step()) {
    const row = stmt.getAsObject() as Record<string, unknown>
    const bookOrder = typeof row.bookOrder === 'number'
      ? row.bookOrder
      : typeof row.bookOrder === 'string'
        ? parseInt(row.bookOrder, 10)
        : NaN
    const chapterNumber = typeof row.chapterNumber === 'number'
      ? row.chapterNumber
      : typeof row.chapterNumber === 'string'
        ? parseInt(row.chapterNumber, 10)
        : NaN
    const chapterJson = typeof row.chapterJson === 'string' ? row.chapterJson : ''

    if (!Number.isInteger(bookOrder) || bookOrder < 1 || bookOrder > 66) continue
    if (!Number.isInteger(chapterNumber) || chapterNumber <= 0 || !chapterJson) continue

    let parsed: unknown
    try {
      parsed = JSON.parse(chapterJson)
    } catch {
      continue
    }
    if (!parsed || typeof parsed !== 'object') continue

    const content = (parsed as { content?: unknown }).content
    if (!Array.isArray(content)) continue

    for (const entry of content) {
      if (!entry || typeof entry !== 'object') continue
      const verseObj = entry as Record<string, unknown>
      if (verseObj.type !== 'verse') continue

      const rawVerse = verseObj.number
      const verseNumber = typeof rawVerse === 'number'
        ? rawVerse
        : typeof rawVerse === 'string'
          ? parseInt(rawVerse, 10)
          : NaN
      if (!Number.isInteger(verseNumber) || verseNumber <= 0) continue

      const text = flattenVerseContent(verseObj.content).replace(/\s+/g, ' ').trim()
      if (!text) continue

      verses.push({
        bookId: bookOrder,
        chapter: chapterNumber,
        verse: verseNumber,
        text,
      })
    }
  }

  stmt.free()
  sourceDb.close()
  return verses
}

function decodeXmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/gi, "'")
    .replace(/&#x2019;/gi, "'")
    .replace(/&nbsp;/g, ' ')
}

function getXmlAttr(tagAttrs: string, key: string): string | null {
  const re = new RegExp(`${key}\\s*=\\s*["']([^"']+)["']`, 'i')
  const match = tagAttrs.match(re)
  return match?.[1] ?? null
}

function parseXmlBible(filePath: string): VerseRecord[] {
  const xml = readUtf8(filePath)
  const tokenRe = /<(\/?)(testament|book|chapter|verse)\b([^>]*)>|([^<]+)/gi

  let currentBook: number | null = null
  let currentChapter: number | null = null
  let currentVerse: number | null = null
  let verseText = ''
  const verses: VerseRecord[] = []

  let match: RegExpExecArray | null
  while ((match = tokenRe.exec(xml)) !== null) {
    const closing = match[1] === '/'
    const tag = (match[2] ?? '').toLowerCase()
    const attrs = match[3] ?? ''
    const textChunk = match[4]

    if (textChunk !== undefined) {
      if (currentVerse !== null) {
        verseText += ` ${decodeXmlEntities(textChunk)}`
      }
      continue
    }

    if (tag === 'book' && !closing) {
      const raw = getXmlAttr(attrs, 'number')
      const n = raw ? parseInt(raw, 10) : NaN
      currentBook = Number.isInteger(n) ? n : null
      continue
    }

    if (tag === 'chapter' && !closing) {
      const raw = getXmlAttr(attrs, 'number')
      const n = raw ? parseInt(raw, 10) : NaN
      currentChapter = Number.isInteger(n) ? n : null
      continue
    }

    if (tag === 'verse' && !closing) {
      const raw = getXmlAttr(attrs, 'number')
      const n = raw ? parseInt(raw, 10) : NaN
      currentVerse = Number.isInteger(n) ? n : null
      verseText = ''
      continue
    }

    if (tag === 'verse' && closing) {
      if (
        currentBook !== null &&
        currentChapter !== null &&
        currentVerse !== null &&
        currentBook >= 1 &&
        currentBook <= 66
      ) {
        const text = verseText.replace(/\s+/g, ' ').trim()
        if (text) {
          verses.push({
            bookId: currentBook,
            chapter: currentChapter,
            verse: currentVerse,
            text,
          })
        }
      }
      currentVerse = null
      verseText = ''
    }
  }

  return verses
}

function loadCommunityManifest(): CommunityTranslationManifest | null {
  if (!existsSync(COMMUNITY_MANIFEST_PATH)) return null
  let parsed: unknown
  try {
    parsed = JSON.parse(readUtf8(COMMUNITY_MANIFEST_PATH))
  } catch (err) {
    console.warn('  WARN Failed to parse resources/bible-imports/manifest.json:', err)
    return null
  }

  if (!parsed || typeof parsed !== 'object') return null
  const root = parsed as Partial<CommunityTranslationManifest>
  if (!Array.isArray(root.translations)) return null
  return { translations: root.translations }
}

function loadCommunityTranslations(SQL: SqlModule, db: SqlDb): void {
  const manifest = loadCommunityManifest()
  if (!manifest?.translations.length) {
    console.log('No community translation manifest found; skipping optional imports.')
    return
  }

  console.log(`Loading ${manifest.translations.length} community translation pack(s)...`)
  for (const entry of manifest.translations) {
    const shortName = entry.shortName?.trim().toUpperCase()
    const displayName = entry.name?.trim()
    if (!shortName || !displayName || !entry.path || !entry.sourceType) {
      console.warn('  WARN Skipping invalid manifest entry:', entry)
      continue
    }

    const sourcePath = isAbsolute(entry.path)
      ? entry.path
      : join(COMMUNITY_IMPORT_DIR, entry.path)

    if (!existsSync(sourcePath)) {
      console.warn(`  WARN ${shortName}: source file not found at ${sourcePath}`)
      continue
    }

    let verses: VerseRecord[] = []
    if (entry.sourceType === 'jsonl') {
      verses = parseCommunityJsonl(sourcePath)
    } else if (entry.sourceType === 'sqlite') {
      const query = entry.query?.trim() || 'SELECT book_id AS bookId, chapter, verse, text FROM verses'
      verses = parseCommunitySqlite(SQL, sourcePath, query)
    } else if (entry.sourceType === 'bible-eng-db') {
      const translationId = entry.translationId?.trim()
      if (!translationId) {
        console.warn(`  WARN ${shortName}: sourceType=bible-eng-db requires translationId`)
        continue
      }
      verses = parseBibleEngDb(SQL, sourcePath, translationId)
    } else {
      verses = parseXmlBible(sourcePath)
    }

    if (!verses.length) {
      console.warn(`  WARN ${shortName}: no usable verses found`)
      continue
    }

    const translationId = upsertTranslation(db, {
      shortName,
      name: displayName,
      language: entry.language ?? 'en',
      isLocal: entry.isLocal !== false,
    })
    const stats = insertVerses(db, translationId, verses)
    updateTranslationCoverage(db, translationId, stats.hasOT, stats.hasNT)
    console.log(`  OK ${shortName}: ${stats.importedRows} verses from ${sourcePath}`)
  }
}

function printCommunityTemplateHint(): void {
  if (existsSync(COMMUNITY_MANIFEST_PATH)) return
  console.log('\nTip: Add optional translation packs in resources/bible-imports/manifest.json')
  console.log('Example entry:')
  console.log(
    JSON.stringify(
      {
        translations: [
          {
            shortName: 'NKJV',
            name: 'New King James Version',
            sourceType: 'sqlite',
            path: 'nkjv.sqlite',
            query: 'SELECT book_id AS bookId, chapter, verse, text FROM verses',
          },
        ],
      },
      null,
      2,
    ),
  )
}

async function main(): Promise<void> {
  console.log('=== ShowTime Bible DB Builder ===\n')

  const dbDir = join(ROOT, 'resources', 'db')
  if (!existsSync(dbDir)) mkdirSync(dbDir, { recursive: true })
  if (!existsSync(COMMUNITY_IMPORT_DIR)) mkdirSync(COMMUNITY_IMPORT_DIR, { recursive: true })

  if (existsSync(DB_PATH)) {
    unlinkSync(DB_PATH)
    console.log('Removed existing bible.db\n')
  }

  const SQL = await initSqlJs()
  const db = new SQL.Database()

  createSchema(db)
  seedBooks(db)
  loadKJV(db)
  loadNIV(db)
  loadCommunityTranslations(SQL, db)

  console.log('Writing bible.db...')
  writeFileSync(DB_PATH, Buffer.from(db.export()))
  db.close()

  const sizeMb = (statSync(DB_PATH).size / (1024 * 1024)).toFixed(1)
  console.log(`\nOK bible.db built at ${DB_PATH} (${sizeMb} MB)`)
  console.log('Note: FTS5 tables are created on first Electron app launch.')
  printCommunityTemplateHint()
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
