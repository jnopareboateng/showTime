import { app, dialog, nativeImage } from 'electron'
import { copyFileSync, existsSync, mkdirSync, statSync, unlinkSync } from 'fs'
import { basename, extname, join } from 'path'
import { pathToFileURL } from 'url'
import { IPC } from '@shared/ipc-channels'
import type { MediaAsset, Settings } from '@shared/types'
import { ipcMain } from 'electron'
import { getDb } from '../db/index'
import { deleteMediaAsset, getMediaAsset, insertMediaAsset, listMediaAssets } from '../db/media-queries'
import { getOperatorWindow } from '../windows/operator-window'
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

function getMediaStorePath(): string {
  const configuredPath = readSettings().mediaStorePath
  const target = configuredPath?.trim() || join(app.getPath('userData'), 'media')
  if (!existsSync(target)) mkdirSync(target, { recursive: true })
  return target
}

function detectMimeType(filePath: string): string {
  const ext = extname(filePath).toLowerCase()
  if (ext === '.png') return 'image/png'
  if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg'
  if (ext === '.gif') return 'image/gif'
  if (ext === '.webp') return 'image/webp'
  return 'application/octet-stream'
}

function createSafeFilename(sourcePath: string): string {
  const stem = basename(sourcePath, extname(sourcePath))
    .replace(/[^a-z0-9-_]+/gi, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase()
  const ext = extname(sourcePath).toLowerCase()
  return `${stem || 'asset'}-${crypto.randomUUID()}${ext}`
}

export function registerMediaHandlers(): void {
  ipcMain.handle(IPC.MEDIA_LIST, (_event, query = '') => {
    try {
      return listMediaAssets(String(query))
    } catch (error) {
      console.error('[media:list]', error)
      return []
    }
  })

  ipcMain.handle(IPC.MEDIA_IMPORT, async (_event, payload?: { kind?: string }) => {
    const win = getOperatorWindow()
    const kind = payload?.kind === 'image' ? 'image' : 'image'
    const result = await dialog.showOpenDialog(win!, {
      title: 'Import Media',
      properties: ['openFile', 'multiSelections'],
      filters: kind === 'image'
        ? [{ name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'gif', 'webp'] }]
        : [{ name: 'Media', extensions: ['png', 'jpg', 'jpeg', 'gif', 'webp'] }],
    })

    if (result.canceled || !result.filePaths.length) return []

    const mediaStorePath = getMediaStorePath()
    const imported: MediaAsset[] = []

    for (const filePath of result.filePaths) {
      try {
        const filename = createSafeFilename(filePath)
        const destination = join(mediaStorePath, filename)
        copyFileSync(filePath, destination)

        const size = nativeImage.createFromPath(destination).getSize()
        const stats = statSync(destination)

        const asset: MediaAsset = {
          id: crypto.randomUUID(),
          name: basename(filePath, extname(filePath)),
          type: 'image',
          filename,
          mimeType: detectMimeType(destination),
          sizeBytes: stats.size,
          width: size.width || null,
          height: size.height || null,
          durationMs: null,
          tags: [],
          category: 'Images',
          colorLabel: null,
          notes: '',
          importedAt: Date.now(),
        }

        imported.push(insertMediaAsset(asset))
      } catch (error) {
        console.error('[media:import]', filePath, error)
      }
    }

    return imported
  })

  ipcMain.handle(IPC.MEDIA_DELETE, (_event, id: string) => {
    try {
      const asset = getMediaAsset(id)
      if (!asset) return false

      const assetPath = join(getMediaStorePath(), asset.filename)
      if (existsSync(assetPath)) {
        unlinkSync(assetPath)
      }

      return deleteMediaAsset(id)
    } catch (error) {
      console.error('[media:delete]', error)
      return false
    }
  })

  ipcMain.handle(IPC.MEDIA_GET_SOURCE, (_event, id: string) => {
    try {
      const asset = getMediaAsset(id)
      if (!asset) return null
      return pathToFileURL(join(getMediaStorePath(), asset.filename)).href
    } catch (error) {
      console.error('[media:get-source]', error)
      return null
    }
  })
}
