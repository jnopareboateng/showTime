import { create } from 'zustand'
import type {
  Translation,
  TranslationId,
  BookAutocompleteResult,
  BiblePassage,
  ShorthandState,
} from '@shared/types'
import { useAppStore } from './app-store'

type SearchOverlayMode = 'closed' | 'shorthand' | 'fulltext'

interface BibleState {
  translations: Translation[]
  activeTranslation: TranslationId

  overlayMode: SearchOverlayMode
  shorthand: ShorthandState
  fulltextQuery: string
  autocompleteResults: BookAutocompleteResult[]
  lastPassage: BiblePassage | null
  collection: BiblePassage[]

  // Actions
  setTranslations: (ts: Translation[]) => void
  setActiveTranslation: (id: TranslationId) => void
  cycleTranslation: () => void

  openOverlay: (mode?: SearchOverlayMode) => void
  closeOverlay: () => void

  setShorthand: (s: Partial<ShorthandState>) => void
  resetShorthand: () => void
  setAutocompleteResults: (r: BookAutocompleteResult[]) => void

  setFulltextQuery: (q: string) => void
  setLastPassage: (p: BiblePassage | null) => void
  addToCollection: (p: BiblePassage) => void
  removeFromCollection: (index: number) => void
  reorderCollection: (fromIndex: number, toIndex: number) => void
  clearCollection: () => void
}

const INITIAL_SHORTHAND: ShorthandState = {
  phase: 'BOOK',
  bookInput: '',
  resolvedBook: null,
  chapter: null,
  verse: null,
  verseEnd: null,
}

export const useBibleStore = create<BibleState>()((set, get) => ({
  translations: [],
  activeTranslation: 'KJV',

  overlayMode: 'closed',
  shorthand: { ...INITIAL_SHORTHAND },
  fulltextQuery: '',
  autocompleteResults: [],
  lastPassage: null,
  collection: [],

  setTranslations: (translations) => set({ translations }),

  setActiveTranslation: (id) => {
    set({ activeTranslation: id })
    useAppStore.getState().updateSettings({ defaultTranslation: id })
  },

  cycleTranslation: () => {
    const { translations, activeTranslation } = get()
    if (!translations.length) return
    const idx = translations.findIndex(t => t.id === activeTranslation)
    const next = translations[(idx + 1) % translations.length]
    if (next) get().setActiveTranslation(next.id)
  },

  openOverlay: (mode = 'shorthand') => set({ overlayMode: mode }),
  closeOverlay: () => set({ overlayMode: 'closed', shorthand: { ...INITIAL_SHORTHAND }, autocompleteResults: [] }),

  setShorthand: (s) => set(prev => ({ shorthand: { ...prev.shorthand, ...s } })),
  resetShorthand: () => set({ shorthand: { ...INITIAL_SHORTHAND }, autocompleteResults: [] }),

  setAutocompleteResults: (r) => set({ autocompleteResults: r }),
  setFulltextQuery: (q) => set({ fulltextQuery: q }),
  setLastPassage: (p) => set({ lastPassage: p }),
  addToCollection: (passage) => set(prev => ({ collection: [...prev.collection, passage] })),
  removeFromCollection: (index) => set(prev => ({
    collection: prev.collection.filter((_, i) => i !== index),
  })),
  reorderCollection: (fromIndex, toIndex) => set(prev => {
    if (
      fromIndex < 0 || toIndex < 0 ||
      fromIndex >= prev.collection.length || toIndex >= prev.collection.length ||
      fromIndex === toIndex
    ) {
      return prev
    }
    const next = [...prev.collection]
    const [moved] = next.splice(fromIndex, 1)
    if (!moved) return prev
    next.splice(toIndex, 0, moved)
    return { collection: next }
  }),
  clearCollection: () => set({ collection: [] }),
}))
