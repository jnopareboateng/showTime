import { create } from 'zustand'
import type { MediaAsset, MediaType } from '@shared/types'

interface MediaState {
  assets: MediaAsset[]
  filter: MediaType | 'all'
  query: string
  loading: boolean
  importMsg: string

  // Actions
  setFilter: (filter: MediaType | 'all') => void
  setQuery: (q: string) => void
  load: () => Promise<void>
  importFiles: () => Promise<void>
  deleteAsset: (id: string) => Promise<void>
  setImportMsg: (msg: string) => void
}

export const useMediaStore = create<MediaState>((set, get) => ({
  assets: [],
  filter: 'all',
  query: '',
  loading: false,
  importMsg: '',

  setFilter: (filter) => { set({ filter }); void get().load() },

  setQuery: (query) => set({ query }),

  load: async () => {
    set({ loading: true })
    try {
      const type = get().filter === 'all' ? undefined : get().filter
      const assets = await window.api.media.list(type)
      set({ assets })
    } finally {
      set({ loading: false })
    }
  },

  importFiles: async () => {
    set({ importMsg: '' })
    const result = await window.api.media.import()
    if (result.imported > 0) {
      set({ importMsg: `Imported ${result.imported} file${result.imported > 1 ? 's' : ''}` })
      void get().load()
    } else if (result.skipped > 0) {
      set({ importMsg: `${result.skipped} skipped` })
    }
    setTimeout(() => set({ importMsg: '' }), 3000)
  },

  deleteAsset: async (id: string) => {
    await window.api.media.delete(id)
    set(s => ({ assets: s.assets.filter(a => a.id !== id) }))
  },

  setImportMsg: (msg) => set({ importMsg: msg }),
}))
