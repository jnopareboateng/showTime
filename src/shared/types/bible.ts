export type TranslationId = string // e.g. 'KJV', 'NIV', 'WEB'

export interface Translation {
  id: TranslationId
  name: string         // "King James Version"
  shortName: string    // "KJV"
  language: string     // "en"
  isLocal: boolean     // true = bundled SQLite, false = API.Bible fallback
  hasOT: boolean
  hasNT: boolean
}

export interface BibleBook {
  id: number           // canonical order 1–66
  name: string         // "Genesis"
  shortName: string    // "Gen"
  aliases: string[]    // ["Ge", "Gen", "Genesis"]
  testament: 'OT' | 'NT'
  chapterCount: number
}

export interface BibleVerse {
  translation: TranslationId
  book: string         // "John"
  bookId: number
  chapter: number
  verse: number
  text: string
}

export interface BiblePassage {
  translation: TranslationId
  book: string
  bookId: number
  chapter: number
  verseStart: number
  verseEnd: number
  verses: BibleVerse[]
}

export interface BibleSearchResult {
  verse: BibleVerse
  rank: number         // FTS5 rank (lower = more relevant)
}

export interface BookAutocompleteResult {
  book: BibleBook
  matchedAlias: string // what substring matched
}

/** State machine phases for shorthand input. */
export type ShorthandPhase = 'BOOK' | 'CHAPTER' | 'VERSE'

export interface ShorthandState {
  phase: ShorthandPhase
  bookInput: string
  resolvedBook: BibleBook | null
  chapter: number | null
  verse: number | null
  verseEnd: number | null  // for ranges like 5-9
}
