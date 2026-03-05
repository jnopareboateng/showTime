import { ipcMain } from 'electron'
import { IPC } from '@shared/ipc-channels'
import type { CommunityLyricsDraft, Settings, Song } from '@shared/types'
import { getSongById, listSongs, upsertSong, deleteSong, saveCommunityDraftAsSong } from '../db/song-queries'
import { communityFetchLyrics, communitySearchLyrics } from '../services/crawl4ai-service'
import { getDb } from '../db/index'
import { DEFAULT_SETTINGS } from '@shared/types'

function readSettings(): Settings {
  const db = getDb()
  const row = db.prepare("SELECT value FROM settings WHERE key = 'app_settings'").get() as
    | { value: string }
    | undefined
  if (!row) return { ...DEFAULT_SETTINGS }
  try {
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(row.value) as Partial<Settings>) }
  } catch {
    return { ...DEFAULT_SETTINGS }
  }
}

function isConsentGranted(): boolean {
  return !!readSettings().communityImportConsent
}

export function registerSongHandlers(): void {
  ipcMain.handle(IPC.SONG_LIST, (_event, query = '', limit = 50) => {
    try {
      return listSongs(String(query), Number(limit) || 50)
    } catch (err) {
      console.error('[song:list]', err)
      return []
    }
  })

  ipcMain.handle(IPC.SONG_GET, (_event, id: string) => {
    try {
      return getSongById(id)
    } catch (err) {
      console.error('[song:get]', err)
      return null
    }
  })

  ipcMain.handle(IPC.SONG_SAVE, (_event, song: Song) => {
    try {
      return upsertSong(song)
    } catch (err) {
      console.error('[song:save]', err)
      return null
    }
  })

  ipcMain.handle(IPC.SONG_DELETE, (_event, id: string) => {
    try {
      return deleteSong(id)
    } catch (err) {
      console.error('[song:delete]', err)
      return false
    }
  })

  ipcMain.handle(IPC.SONG_COMMUNITY_SEARCH, async (_event, query: string) => {
    if (!isConsentGranted()) {
      return { ok: false, candidates: [], error: 'Community import consent required.' }
    }
    try {
      return await communitySearchLyrics(String(query))
    } catch (err) {
      console.error('[song:community-search]', err)
      return { ok: false, candidates: [], error: 'Community search failed.' }
    }
  })

  ipcMain.handle(IPC.SONG_COMMUNITY_FETCH, async (_event, url: string, title = '') => {
    if (!isConsentGranted()) {
      return { ok: false, draft: null, error: 'Community import consent required.' }
    }
    try {
      return await communityFetchLyrics(String(url), String(title))
    } catch (err) {
      console.error('[song:community-fetch]', err)
      return { ok: false, draft: null, error: 'Community fetch failed.' }
    }
  })

  ipcMain.handle(IPC.SONG_COMMUNITY_SAVE, (_event, draft: CommunityLyricsDraft, linesPerSlide = 4) => {
    try {
      const saved = saveCommunityDraftAsSong(draft, Number(linesPerSlide) || 4)
      return { ok: true, song: saved }
    } catch (err) {
      console.error('[song:community-save]', err)
      return { ok: false, song: null, error: 'Failed to save imported lyrics.' }
    }
  })
}
