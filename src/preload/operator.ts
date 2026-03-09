/**
 * Operator window preload — context bridge.
 *
 * Exposes a typed `window.api` object to the renderer.
 * The renderer has ZERO access to Node.js or Electron APIs directly.
 * All cross-process calls go through this narrow, auditable surface.
 */

import { contextBridge, ipcRenderer } from 'electron'
import { IPC } from '@shared/ipc-channels'
import type {
  BibleVerse,
  BiblePassage,
  BibleSearchResult,
  BookAutocompleteResult,
  Translation,
  TranslationId,
  DisplayInfo,
  DisplayProfile,
  OutputAssignment,
  OutputSlidePayload,
  Playlist,
  Settings,
} from '@shared/types'

const api = {
  // ─── Bible ──────────────────────────────────────────────────────────────
  bible: {
    bookAutocomplete: (input: string): Promise<BookAutocompleteResult[]> =>
      ipcRenderer.invoke(IPC.BIBLE_BOOK_AUTOCOMPLETE, input),

    listTranslations: (): Promise<Translation[]> =>
      ipcRenderer.invoke(IPC.BIBLE_LIST_TRANSLATIONS),

    getVerse: (
      translation: TranslationId,
      bookId: number,
      chapter: number,
      verse: number,
    ): Promise<BibleVerse | null> =>
      ipcRenderer.invoke(IPC.BIBLE_GET_VERSE, translation, bookId, chapter, verse),

    getPassage: (
      translation: TranslationId,
      bookId: number,
      chapter: number,
      verseStart: number,
      verseEnd: number,
    ): Promise<BiblePassage | null> =>
      ipcRenderer.invoke(IPC.BIBLE_GET_PASSAGE, translation, bookId, chapter, verseStart, verseEnd),

    search: (query: string, translation: TranslationId): Promise<BibleSearchResult[]> =>
      ipcRenderer.invoke(IPC.BIBLE_SEARCH, query, translation),
  },

  // ─── Playlist ───────────────────────────────────────────────────────────
  playlist: {
    new: (): Promise<Playlist> =>
      ipcRenderer.invoke(IPC.PLAYLIST_NEW),

    open: (): Promise<Playlist | null> =>
      ipcRenderer.invoke(IPC.PLAYLIST_OPEN),

    save: (playlist: Playlist, filePath?: string): Promise<string | null> =>
      ipcRenderer.invoke(IPC.PLAYLIST_SAVE, playlist, filePath),
  },

  // ─── Output ─────────────────────────────────────────────────────────────
  output: {
    showSlide: (payload: OutputSlidePayload): Promise<boolean> =>
      ipcRenderer.invoke(IPC.OUTPUT_SHOW_SLIDE, payload),

    toggleFullscreen: (): Promise<boolean> => ipcRenderer.invoke(IPC.OUTPUT_TOGGLE_FULLSCREEN),
    blackout: (): Promise<boolean> => ipcRenderer.invoke(IPC.OUTPUT_BLACKOUT),
    white:    (): Promise<boolean> => ipcRenderer.invoke(IPC.OUTPUT_WHITE),
    logo:     (): Promise<boolean> => ipcRenderer.invoke(IPC.OUTPUT_LOGO),
    clear:    (): Promise<boolean> => ipcRenderer.invoke(IPC.OUTPUT_CLEAR),
  },

  // ─── Display ────────────────────────────────────────────────────────────
  display: {
    list: (): Promise<DisplayInfo[]> =>
      ipcRenderer.invoke(IPC.DISPLAY_LIST),

    assign: (assignment: OutputAssignment): Promise<boolean> =>
      ipcRenderer.invoke(IPC.DISPLAY_ASSIGN, assignment),

    saveProfile: (profile: DisplayProfile): Promise<boolean> =>
      ipcRenderer.invoke(IPC.DISPLAY_PROFILE_SAVE, profile),

    loadProfile: (id: string): Promise<DisplayProfile | null> =>
      ipcRenderer.invoke(IPC.DISPLAY_PROFILE_LOAD, id),

    listProfiles: (): Promise<DisplayProfile[]> =>
      ipcRenderer.invoke(IPC.DISPLAY_PROFILE_LIST),

    onChanged: (cb: () => void): (() => void) => {
      const handler = (): void => cb()
      ipcRenderer.on(IPC.DISPLAY_CHANGED, handler)
      return () => ipcRenderer.off(IPC.DISPLAY_CHANGED, handler)
    },
  },

  // ─── Settings ───────────────────────────────────────────────────────────
  settings: {
    getAll: (): Promise<Settings> =>
      ipcRenderer.invoke(IPC.SETTINGS_GET_ALL),

    set: (partial: Partial<Settings>): Promise<boolean> =>
      ipcRenderer.invoke(IPC.SETTINGS_SET, partial),
  },
}

contextBridge.exposeInMainWorld('api', api)

// Type declaration merged into global for renderer TypeScript
export type OperatorApi = typeof api
