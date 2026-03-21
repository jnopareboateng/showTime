import { create } from 'zustand'
import { subscribeWithSelector } from 'zustand/middleware'
import type { Playlist, PlaylistItem, Slide } from '@shared/types'
import { UNDO_DEPTH_DEFAULT } from '@shared/constants'
import { useAppStore } from './app-store'

interface UndoEntry {
  activeItemIndex: number
  activeSlideIndex: number
  slideSnapshot: Slide | null
}

interface PlaylistState {
  playlist: Playlist | null
  filePath: string | null
  isDirty: boolean

  activeItemIndex: number
  activeSlideIndex: number

  // Live output undo stack — records what was sent to output
  undoStack: UndoEntry[]

  // Actions
  setPlaylist: (playlist: Playlist, filePath?: string) => void
  updatePlaylist: (partial: Partial<Playlist>) => void

  setActiveItem: (itemIndex: number, slideIndex?: number) => void
  setActiveSlide: (slideIndex: number) => void
  reorderItems: (fromIndex: number, toIndex: number) => void
  removeItem: (index: number) => void
  moveActiveItem: (direction: 'up' | 'down') => void
  advance: () => void
  previous: () => void
  jumpToItem: (itemIndex: number) => void

  pushUndo: (entry: UndoEntry) => void
  undo: () => UndoEntry | null

  markDirty: () => void
  markClean: () => void

  // Computed helpers
  activeItem: () => PlaylistItem | null
  activeSlide: () => Slide | null
  nextSlide: () => Slide | null
}

export const usePlaylistStore = create<PlaylistState>()(
  subscribeWithSelector((set, get) => ({
    playlist: null,
    filePath: null,
    isDirty: false,

    activeItemIndex: 0,
    activeSlideIndex: 0,
    undoStack: [],

    setPlaylist: (playlist, filePath) => {
      set({ playlist, filePath: filePath ?? null, isDirty: false, activeItemIndex: 0, activeSlideIndex: 0, undoStack: [] })
    },

    updatePlaylist: (partial) => {
      set(s => ({
        playlist: s.playlist ? { ...s.playlist, ...partial } : null,
        isDirty: true,
      }))
    },

    setActiveItem: (itemIndex, slideIndex = 0) => {
      set({ activeItemIndex: itemIndex, activeSlideIndex: slideIndex })
    },

    setActiveSlide: (slideIndex) => set({ activeSlideIndex: slideIndex }),

    reorderItems: (fromIndex, toIndex) => {
      const { playlist, activeItemIndex } = get()
      if (!playlist) return
      const itemCount = playlist.items.length
      if (
        fromIndex < 0 || toIndex < 0 ||
        fromIndex >= itemCount || toIndex >= itemCount ||
        fromIndex === toIndex
      ) return

      const items = [...playlist.items]
      const [moved] = items.splice(fromIndex, 1)
      if (!moved) return
      items.splice(toIndex, 0, moved)

      let nextActive = activeItemIndex
      if (activeItemIndex === fromIndex) {
        nextActive = toIndex
      } else if (fromIndex < activeItemIndex && toIndex >= activeItemIndex) {
        nextActive = activeItemIndex - 1
      } else if (fromIndex > activeItemIndex && toIndex <= activeItemIndex) {
        nextActive = activeItemIndex + 1
      }

      set({
        playlist: { ...playlist, items },
        activeItemIndex: nextActive,
        isDirty: true,
      })
    },

    removeItem: (index) => {
      const { playlist, activeItemIndex } = get()
      if (!playlist || index < 0 || index >= playlist.items.length) return
      const items = [...playlist.items]
      items.splice(index, 1)

      let nextActive = activeItemIndex
      if (activeItemIndex === index) {
        nextActive = Math.max(0, index - 1)
      } else if (activeItemIndex > index) {
        nextActive = activeItemIndex - 1
      }

      set({
        playlist: { ...playlist, items },
        activeItemIndex: nextActive,
        isDirty: true,
      })
    },

    moveActiveItem: (direction) => {
      const { playlist, activeItemIndex } = get()
      if (!playlist) return
      const targetIndex = direction === 'up' ? activeItemIndex - 1 : activeItemIndex + 1
      if (targetIndex < 0 || targetIndex >= playlist.items.length) return
      get().reorderItems(activeItemIndex, targetIndex)
    },

    advance: () => {
      const { playlist, activeItemIndex, activeSlideIndex } = get()
      if (!playlist) return

      const item = playlist.items[activeItemIndex]
      if (!item) return

      if (activeSlideIndex < item.slides.length - 1) {
        // Next slide within current item
        set({ activeSlideIndex: activeSlideIndex + 1 })
      } else if (activeItemIndex < playlist.items.length - 1) {
        // First slide of next item
        set({ activeItemIndex: activeItemIndex + 1, activeSlideIndex: 0 })
      }
      // At end of show — do nothing (safe)
    },

    previous: () => {
      const { playlist, activeItemIndex, activeSlideIndex } = get()
      if (!playlist) return

      if (activeSlideIndex > 0) {
        set({ activeSlideIndex: activeSlideIndex - 1 })
      } else if (activeItemIndex > 0) {
        const prevItem = playlist.items[activeItemIndex - 1]
        if (prevItem) {
          set({
            activeItemIndex: activeItemIndex - 1,
            activeSlideIndex: Math.max(0, prevItem.slides.length - 1),
          })
        }
      }
    },

    jumpToItem: (itemIndex) => {
      const { playlist } = get()
      if (!playlist || itemIndex < 0 || itemIndex >= playlist.items.length) return
      set({ activeItemIndex: itemIndex, activeSlideIndex: 0 })
    },

    pushUndo: (entry) => {
      const depth = useAppStore.getState().settings.undoDepth ?? UNDO_DEPTH_DEFAULT
      set(s => ({
        undoStack: [entry, ...s.undoStack].slice(0, depth),
      }))
    },

    undo: () => {
      const { undoStack } = get()
      if (!undoStack.length) return null
      const [top, ...rest] = undoStack
      set({ undoStack: rest })
      return top ?? null
    },

    markDirty: () => set({ isDirty: true }),
    markClean: () => set({ isDirty: false }),

    // ─── Computed ──────────────────────────────────────────────────────────

    activeItem: () => {
      const { playlist, activeItemIndex } = get()
      return playlist?.items[activeItemIndex] ?? null
    },

    activeSlide: () => {
      const { playlist, activeItemIndex, activeSlideIndex } = get()
      return playlist?.items[activeItemIndex]?.slides[activeSlideIndex] ?? null
    },

    nextSlide: () => {
      const { playlist, activeItemIndex, activeSlideIndex } = get()
      if (!playlist) return null
      const item = playlist.items[activeItemIndex]
      if (!item) return null
      if (activeSlideIndex + 1 < item.slides.length) {
        return item.slides[activeSlideIndex + 1] ?? null
      }
      const nextItem = playlist.items[activeItemIndex + 1]
      return nextItem?.slides[0] ?? null
    },
  })),
)
