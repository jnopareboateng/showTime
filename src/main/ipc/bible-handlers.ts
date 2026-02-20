import { ipcMain } from 'electron'
import { IPC } from '@shared/ipc-channels'
import {
  bookAutocomplete,
  listTranslations,
  getVerse,
  getPassage,
  searchVerses,
} from '../db/bible-queries'
import type { TranslationId } from '@shared/types'

export function registerBibleHandlers(): void {
  // Book autocomplete — called on every keypress, must be < 50ms
  ipcMain.handle(IPC.BIBLE_BOOK_AUTOCOMPLETE, (_event, input: string) => {
    try {
      return bookAutocomplete(input)
    } catch (err) {
      console.error('[bible:book-autocomplete]', err)
      return []
    }
  })

  ipcMain.handle(IPC.BIBLE_LIST_TRANSLATIONS, () => {
    try {
      return listTranslations()
    } catch (err) {
      console.error('[bible:list-translations]', err)
      return []
    }
  })

  ipcMain.handle(
    IPC.BIBLE_GET_VERSE,
    (_event, translation: TranslationId, bookId: number, chapter: number, verse: number) => {
      try {
        return getVerse(translation, bookId, chapter, verse)
      } catch (err) {
        console.error('[bible:get-verse]', err)
        return null
      }
    },
  )

  ipcMain.handle(
    IPC.BIBLE_GET_PASSAGE,
    (
      _event,
      translation: TranslationId,
      bookId: number,
      chapter: number,
      verseStart: number,
      verseEnd: number,
    ) => {
      try {
        return getPassage(translation, bookId, chapter, verseStart, verseEnd)
      } catch (err) {
        console.error('[bible:get-passage]', err)
        return null
      }
    },
  )

  ipcMain.handle(
    IPC.BIBLE_SEARCH,
    (_event, query: string, translation: TranslationId) => {
      try {
        return searchVerses(query, translation)
      } catch (err) {
        console.error('[bible:search]', err)
        return []
      }
    },
  )
}
