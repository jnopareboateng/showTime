import { describe, it, expect, beforeEach } from 'vitest'
import { useBibleStore } from '../renderer/stores/bible-store'
import type { BiblePassage, Translation } from '@shared/types'

function makePassage(book: string, chapter: number, verse: number): BiblePassage {
  return {
    translation: 'KJV',
    book,
    bookId: 1,
    chapter,
    verseStart: verse,
    verseEnd: verse,
    verses: [{ id: 1, bookId: 1, book, chapter, verse, text: 'Test verse.', translation: 'KJV' }],
  }
}

const TRANSLATIONS: Translation[] = [
  { id: 'KJV', name: 'King James Version', shortName: 'KJV', language: 'en' },
  { id: 'NIV', name: 'New International Version', shortName: 'NIV', language: 'en' },
]

describe('bible-store', () => {
  beforeEach(() => {
    useBibleStore.setState({
      translations: [],
      activeTranslation: 'KJV',
      overlayMode: 'closed',
      shorthand: { phase: 'BOOK', bookInput: '', resolvedBook: null, chapter: null, verse: null, verseEnd: null },
      fulltextQuery: '',
      autocompleteResults: [],
      lastPassage: null,
      collection: [],
    })
  })

  it('setTranslations stores translations', () => {
    useBibleStore.getState().setTranslations(TRANSLATIONS)
    expect(useBibleStore.getState().translations).toEqual(TRANSLATIONS)
  })

  it('cycleTranslation advances through translations', () => {
    useBibleStore.getState().setTranslations(TRANSLATIONS)
    useBibleStore.setState({ activeTranslation: 'KJV' })
    useBibleStore.getState().cycleTranslation()
    expect(useBibleStore.getState().activeTranslation).toBe('NIV')
  })

  it('cycleTranslation wraps around', () => {
    useBibleStore.getState().setTranslations(TRANSLATIONS)
    useBibleStore.setState({ activeTranslation: 'NIV' })
    useBibleStore.getState().cycleTranslation()
    expect(useBibleStore.getState().activeTranslation).toBe('KJV')
  })

  it('openOverlay sets overlay mode', () => {
    useBibleStore.getState().openOverlay('shorthand')
    expect(useBibleStore.getState().overlayMode).toBe('shorthand')
  })

  it('closeOverlay resets shorthand and results', () => {
    useBibleStore.setState({ overlayMode: 'shorthand', autocompleteResults: [{ book: {} as any, matchedAlias: 'jo' }] })
    useBibleStore.getState().closeOverlay()
    expect(useBibleStore.getState().overlayMode).toBe('closed')
    expect(useBibleStore.getState().autocompleteResults).toHaveLength(0)
  })

  it('addToCollection appends passage', () => {
    const p = makePassage('John', 3, 16)
    useBibleStore.getState().addToCollection(p)
    expect(useBibleStore.getState().collection).toHaveLength(1)
    expect(useBibleStore.getState().collection[0]).toBe(p)
  })

  it('removeFromCollection removes by index', () => {
    const p1 = makePassage('John', 3, 16)
    const p2 = makePassage('John', 3, 17)
    useBibleStore.getState().addToCollection(p1)
    useBibleStore.getState().addToCollection(p2)
    useBibleStore.getState().removeFromCollection(0)
    expect(useBibleStore.getState().collection).toHaveLength(1)
    expect(useBibleStore.getState().collection[0]).toBe(p2)
  })

  it('reorderCollection swaps passages', () => {
    const p1 = makePassage('John', 3, 16)
    const p2 = makePassage('John', 3, 17)
    const p3 = makePassage('John', 3, 18)
    useBibleStore.getState().addToCollection(p1)
    useBibleStore.getState().addToCollection(p2)
    useBibleStore.getState().addToCollection(p3)
    useBibleStore.getState().reorderCollection(0, 2)
    const { collection } = useBibleStore.getState()
    expect(collection[0]).toBe(p2)
    expect(collection[1]).toBe(p3)
    expect(collection[2]).toBe(p1)
  })

  it('clearCollection empties collection', () => {
    useBibleStore.getState().addToCollection(makePassage('John', 3, 16))
    useBibleStore.getState().clearCollection()
    expect(useBibleStore.getState().collection).toHaveLength(0)
  })

  it('setLastPassage stores passage', () => {
    const p = makePassage('Genesis', 1, 1)
    useBibleStore.getState().setLastPassage(p)
    expect(useBibleStore.getState().lastPassage).toBe(p)
  })

  it('setShorthand merges partial shorthand', () => {
    useBibleStore.getState().setShorthand({ bookInput: 'John' })
    expect(useBibleStore.getState().shorthand.bookInput).toBe('John')
    expect(useBibleStore.getState().shorthand.phase).toBe('BOOK') // unchanged
  })

  it('resetShorthand clears shorthand state', () => {
    useBibleStore.getState().setShorthand({ bookInput: 'John', chapter: 3 })
    useBibleStore.getState().resetShorthand()
    expect(useBibleStore.getState().shorthand.bookInput).toBe('')
    expect(useBibleStore.getState().shorthand.chapter).toBeNull()
  })
})
