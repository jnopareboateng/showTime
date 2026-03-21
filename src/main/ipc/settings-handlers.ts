import { ipcMain, dialog } from 'electron'
import { IPC } from '@shared/ipc-channels'
import { getDb } from '../db/index'
import { DEFAULT_SETTINGS } from '@shared/types'
import type { Settings } from '@shared/types'

function readSettings(db: ReturnType<typeof getDb>): Settings {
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

export function registerSettingsHandlers(): void {
  ipcMain.handle(IPC.SETTINGS_GET_ALL, (): Settings => {
    return readSettings(getDb())
  })

  ipcMain.handle(IPC.SETTINGS_GET, (_event, key: keyof Settings) => {
    const settings = readSettings(getDb())
    return settings[key]
  })

  ipcMain.handle(IPC.SETTINGS_SET, (_event, partial: Partial<Settings>) => {
    const db = getDb()
    const current = readSettings(db)
    const updated = { ...current, ...partial }
    db.prepare(`
      INSERT OR REPLACE INTO settings (key, value) VALUES ('app_settings', ?)
    `).run(JSON.stringify(updated))
    return true
  })

  ipcMain.handle(IPC.SETTINGS_BROWSE_MEDIA_PATH, async (): Promise<string | null> => {
    const result = await dialog.showOpenDialog({
      title: 'Select Media Storage Folder',
      properties: ['openDirectory'],
    })
    if (result.canceled || !result.filePaths.length) return null
    return result.filePaths[0]!
  })
}
