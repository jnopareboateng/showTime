import Database from 'better-sqlite3'
import { app } from 'electron'
import { existsSync } from 'fs'
import { join } from 'path'
import type {
  BibleBook,
  BibleVerse,
  BiblePassage,
  BibleSearchResult,
  BookAutocompleteResult,
  Translation,
  TranslationId,
} from '@shared/types'

let _bibleDb: Database.Database | null = null

export function getBibleDb(): Database.Database {
  if (_bibleDb) return _bibleDb

  const dbPath = join(app.getPath('userData'), 'db', 'bible.db')
  if (!existsSync(dbPath)) {
    throw new Error(`bible.db not found at ${dbPath}. Run: npm run build:bible-db`)
  }

  _bibleDb = new Database(dbPath, { readonly: true })
  _bibleDb.pragma('journal_mode = WAL')
  _bibleDb.pragma('temp_store = MEMORY')
  _bibleDb.pragma('mmap_size = 134217728') // 128MB
  return _bibleDb
}

// ─── Translations ──────────────────────────────────────────────────────────

export function listTranslations(): Translation[] {
  const db = getBibleDb()
  return db.prepare(`
    SELECT short_name AS id, name, short_name AS shortName, language,
           is_local AS isLocal, has_ot AS hasOT, has_nt AS hasNT
    FROM translations
    ORDER BY is_local DESC, name
  `).all() as Translation[]
}

// ─── Books ────────────────────────────────────────────────────────────────

export function getBook(bookId: number): BibleBook | null {
  const db = getBibleDb()
  const row = db.prepare(`
    SELECT id, name, short_name AS shortName, testament, chapter_count AS chapterCount
    FROM books WHERE id = ?
  `).get(bookId) as (BibleBook & { aliases_json: string }) | undefined

  if (!row) return null
  return {
    ...row,
    aliases: JSON.parse((row as unknown as { aliases_json: string }).aliases_json ?? '[]'),
  }
}

/**
 * Fuzzy prefix search over book names and aliases.
 * FTS5 prefix query: "mat*" matches "Matthew", "Mateo", etc.
 * Returns top-5 ranked results.
 */
export function bookAutocomplete(
  input: string,
  limit = 5,
): BookAutocompleteResult[] {
  const db = getBibleDb()
  const term = input.trim().toLowerCase().replace(/[^a-z0-9]/g, '') + '*'

  const rows = db.prepare(`
    SELECT b.id, b.name, b.short_name AS shortName, b.testament,
           b.chapter_count AS chapterCount, b.aliases_json,
           baf.matched_alias AS matchedAlias
    FROM books_aliases_fts baf
    JOIN books b ON b.id = baf.book_id
    WHERE baf.alias MATCH ?
    ORDER BY rank
    LIMIT ?
  `).all(term, limit) as Array<{
    id: number; name: string; shortName: string; testament: 'OT' | 'NT'
    chapterCount: number; aliases_json: string; matchedAlias: string
  }>

  return rows.map(r => ({
    book: {
      id: r.id,
      name: r.name,
      shortName: r.shortName,
      testament: r.testament,
      chapterCount: r.chapterCount,
      aliases: JSON.parse(r.aliases_json ?? '[]'),
    },
    matchedAlias: r.matchedAlias,
  }))
}

// ─── Verses ───────────────────────────────────────────────────────────────

export function getVerse(
  translation: TranslationId,
  bookId: number,
  chapter: number,
  verse: number,
): BibleVerse | null {
  const db = getBibleDb()
  const row = db.prepare(`
    SELECT t.short_name AS translationId, b.name AS book, v.book_id AS bookId,
           v.chapter, v.verse, v.text
    FROM verses v
    JOIN books b ON b.id = v.book_id
    JOIN translations t ON t.id = v.translation_id
    WHERE t.short_name = ? AND v.book_id = ? AND v.chapter = ? AND v.verse = ?
  `).get(translation, bookId, chapter, verse) as {
    translationId: string; book: string; bookId: number
    chapter: number; verse: number; text: string
  } | undefined

  if (!row) return null
  return {
    translation: row.translationId as TranslationId,
    book: row.book,
    bookId: row.bookId,
    chapter: row.chapter,
    verse: row.verse,
    text: row.text,
  }
}

export function getPassage(
  translation: TranslationId,
  bookId: number,
  chapter: number,
  verseStart: number,
  verseEnd: number,
): BiblePassage | null {
  const db = getBibleDb()
  const rows = db.prepare(`
    SELECT t.short_name AS translationId, b.name AS book, v.book_id AS bookId,
           v.chapter, v.verse, v.text
    FROM verses v
    JOIN books b ON b.id = v.book_id
    JOIN translations t ON t.id = v.translation_id
    WHERE t.short_name = ? AND v.book_id = ? AND v.chapter = ?
      AND v.verse BETWEEN ? AND ?
    ORDER BY v.verse
  `).all(translation, bookId, chapter, verseStart, verseEnd) as Array<{
    translationId: string; book: string; bookId: number
    chapter: number; verse: number; text: string
  }>

  if (!rows.length) return null

  const verses: BibleVerse[] = rows.map(r => ({
    translation: r.translationId as TranslationId,
    book: r.book,
    bookId: r.bookId,
    chapter: r.chapter,
    verse: r.verse,
    text: r.text,
  }))

  return {
    translation,
    book: verses[0]!.book,
    bookId,
    chapter,
    verseStart,
    verseEnd: verses[verses.length - 1]!.verse,
    verses,
  }
}

/** Full-text search over verse content. FTS5 ranked. */
export function searchVerses(
  query: string,
  translation: TranslationId,
  limit = 20,
): BibleSearchResult[] {
  const db = getBibleDb()
  const term = query.trim()
  if (!term) return []

  const rows = db.prepare(`
    SELECT b.name AS book, v.book_id AS bookId, v.chapter, v.verse, v.text,
           t.short_name AS translationId, vf.rank
    FROM verses_fts vf
    JOIN verses v ON v.rowid = vf.rowid
    JOIN books b ON b.id = v.book_id
    JOIN translations t ON t.id = v.translation_id
    WHERE vf.text MATCH ? AND t.short_name = ?
    ORDER BY vf.rank
    LIMIT ?
  `).all(term, translation, limit) as Array<{
    book: string; bookId: number; chapter: number; verse: number
    text: string; translationId: string; rank: number
  }>

  return rows.map(r => ({
    verse: {
      translation: r.translationId as TranslationId,
      book: r.book,
      bookId: r.bookId,
      chapter: r.chapter,
      verse: r.verse,
      text: r.text,
    },
    rank: r.rank,
  }))
}
