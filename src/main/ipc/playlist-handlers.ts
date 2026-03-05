import { ipcMain, dialog } from 'electron'
import { readFileSync, writeFileSync, renameSync } from 'fs'
import { IPC } from '@shared/ipc-channels'
import { SHOWTIME_FILE_EXT, SCHEMA_VERSION } from '@shared/constants'
import type { Playlist } from '@shared/types'
import { getOperatorWindow } from '../windows/operator-window'

export function registerPlaylistHandlers(): void {
  ipcMain.handle(IPC.PLAYLIST_NEW, (): Playlist => {
    const today = new Date().toISOString().slice(0, 10)
    return {
      schemaVersion: SCHEMA_VERSION,
      id: crypto.randomUUID(),
      name: `Service ${today}`,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      items: [],
      globalTheme: null,
      notes: '',
    }
  })

  ipcMain.handle(IPC.PLAYLIST_OPEN, async (): Promise<Playlist | null> => {
    const win = getOperatorWindow()
    const result = await dialog.showOpenDialog(win!, {
      title: 'Open ShowTime Playlist',
      filters: [{ name: 'ShowTime Playlist', extensions: [SHOWTIME_FILE_EXT.slice(1)] }],
      properties: ['openFile'],
    })
    if (result.canceled || !result.filePaths[0]) return null

    try {
      const raw = readFileSync(result.filePaths[0], 'utf-8')
      const playlist = JSON.parse(raw) as Playlist
      return playlist
    } catch (err) {
      console.error('[playlist:open]', err)
      return null
    }
  })

  ipcMain.handle(IPC.PLAYLIST_SAVE, async (_event, playlist: Playlist, filePath?: string) => {
    const win = getOperatorWindow()
    let targetPath = filePath

    if (!targetPath) {
      const result = await dialog.showSaveDialog(win!, {
        title: 'Save ShowTime Playlist',
        defaultPath: `${playlist.name}${SHOWTIME_FILE_EXT}`,
        filters: [{ name: 'ShowTime Playlist', extensions: [SHOWTIME_FILE_EXT.slice(1)] }],
      })
      if (result.canceled || !result.filePath) return null
      targetPath = result.filePath
    }

    // Atomic write: write to .tmp then rename
    const tmpPath = targetPath + '.tmp'
    const updated: Playlist = { ...playlist, updatedAt: Date.now() }
    writeFileSync(tmpPath, JSON.stringify(updated, null, 0), 'utf-8')
    renameSync(tmpPath, targetPath)

    return targetPath
  })
}
