import { ipcMain, dialog, nativeImage } from 'electron'
import { readFileSync, copyFileSync, existsSync, mkdirSync, unlinkSync } from 'fs'
import { join, extname, basename } from 'path'
import { app } from 'electron'
import { IPC } from '@shared/ipc-channels'
import { listMedia, createMedia, deleteMedia, getMedia, mediaFilenameExists } from '../db/media-queries'
import { getOperatorWindow } from '../windows/operator-window'
import type { MediaAsset, MediaType } from '@shared/types'

function getMediaDir(): string {
  const dir = join(app.getPath('userData'), 'media')
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true })
  return dir
}

function makeId(): string {
  return `media-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

function mimeFromExt(ext: string): { mime: string; type: MediaType } | null {
  const map: Record<string, { mime: string; type: MediaType }> = {
    jpg:  { mime: 'image/jpeg',  type: 'image' },
    jpeg: { mime: 'image/jpeg',  type: 'image' },
    png:  { mime: 'image/png',   type: 'image' },
    gif:  { mime: 'image/gif',   type: 'image' },
    webp: { mime: 'image/webp',  type: 'image' },
    bmp:  { mime: 'image/bmp',   type: 'image' },
    mp4:  { mime: 'video/mp4',   type: 'video' },
    mov:  { mime: 'video/quicktime', type: 'video' },
    webm: { mime: 'video/webm',  type: 'video' },
    avi:  { mime: 'video/x-msvideo', type: 'video' },
    mkv:  { mime: 'video/x-matroska', type: 'video' },
    mp3:  { mime: 'audio/mpeg',  type: 'audio' },
    wav:  { mime: 'audio/wav',   type: 'audio' },
    ogg:  { mime: 'audio/ogg',   type: 'audio' },
    m4a:  { mime: 'audio/mp4',   type: 'audio' },
    aac:  { mime: 'audio/aac',   type: 'audio' },
    flac: { mime: 'audio/flac',  type: 'audio' },
  }
  return map[ext.toLowerCase()] ?? null
}

/** Generate a base64 thumbnail for images using Electron's nativeImage */
function imageThumbnail(filePath: string, maxPx = 320): string | null {
  try {
    const img = nativeImage.createFromPath(filePath)
    if (img.isEmpty()) return null
    const size = img.getSize()
    const scale = Math.min(maxPx / size.width, maxPx / size.height, 1)
    const resized = img.resize({ width: Math.round(size.width * scale), height: Math.round(size.height * scale) })
    return resized.toDataURL()
  } catch {
    return null
  }
}

export function registerMediaHandlers(): void {
  // List all or filtered by type
  ipcMain.handle(IPC.MEDIA_LIST, (_event, type?: MediaType) => listMedia(type))

  // Import files via dialog
  ipcMain.handle(IPC.MEDIA_IMPORT, async (): Promise<{ imported: number; skipped: number; assets: MediaAsset[] }> => {
    const win = getOperatorWindow()
    const result = await dialog.showOpenDialog(win!, {
      title: 'Import Media',
      filters: [
        { name: 'Images',     extensions: ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp'] },
        { name: 'Videos',     extensions: ['mp4', 'mov', 'webm', 'avi', 'mkv'] },
        { name: 'Audio',      extensions: ['mp3', 'wav', 'ogg', 'm4a', 'aac', 'flac'] },
        { name: 'All Media',  extensions: ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'mp4', 'mov', 'webm', 'avi', 'mkv', 'mp3', 'wav', 'ogg', 'm4a', 'aac', 'flac'] },
      ],
      properties: ['openFile', 'multiSelections'],
    })

    if (result.canceled || !result.filePaths.length) {
      return { imported: 0, skipped: 0, assets: [] }
    }

    const mediaDir = getMediaDir()
    let imported = 0
    let skipped = 0
    const assets: MediaAsset[] = []

    for (const filePath of result.filePaths) {
      try {
        const ext = extname(filePath).slice(1).toLowerCase()
        const info = mimeFromExt(ext)
        if (!info) { skipped++; continue }

        const origName = basename(filePath, extname(filePath))
        let filename = `${origName}.${ext}`
        // Deduplicate filename
        if (mediaFilenameExists(filename)) {
          filename = `${origName}-${Date.now()}.${ext}`
        }

        const destPath = join(mediaDir, filename)
        copyFileSync(filePath, destPath)

        const buf = readFileSync(filePath)
        let width: number | null = null
        let height: number | null = null

        if (info.type === 'image') {
          try {
            const img = nativeImage.createFromPath(filePath)
            if (!img.isEmpty()) {
              const s = img.getSize()
              width = s.width
              height = s.height
            }
          } catch { /* ignore */ }
        }

        const asset: MediaAsset = {
          id: makeId(),
          name: origName,
          type: info.type,
          filename,
          mimeType: info.mime,
          sizeBytes: buf.length,
          width,
          height,
          durationMs: null,  // video duration requires ffprobe (Sprint 5)
          tags: [],
          category: '',
          colorLabel: null,
          notes: '',
          importedAt: Date.now(),
        }

        createMedia(asset)
        assets.push(asset)
        imported++
      } catch (err) {
        console.error('[media:import]', filePath, err)
        skipped++
      }
    }

    return { imported, skipped, assets }
  })

  // Get thumbnail for an asset (images only — base64 data URL)
  ipcMain.handle(IPC.MEDIA_THUMBNAIL, (_event, id: string): string | null => {
    const asset = getMedia(id)
    if (!asset || asset.type !== 'image') return null
    const filePath = join(getMediaDir(), asset.filename)
    if (!existsSync(filePath)) return null
    return imageThumbnail(filePath)
  })

  // Resolve absolute file:// URL for an asset (used by audio player)
  ipcMain.handle(IPC.MEDIA_RESOLVE_PATH, (_event, id: string): string | null => {
    const asset = getMedia(id)
    if (!asset) return null
    const filePath = join(getMediaDir(), asset.filename)
    if (!existsSync(filePath)) return null
    // Use the custom media:// protocol — file:// is blocked by webSecurity
    return `media://local/${encodeURIComponent(asset.filename)}`
  })

  // Delete asset — removes DB record and file
  ipcMain.handle(IPC.MEDIA_DELETE, (_event, id: string): boolean => {
    const asset = getMedia(id)
    if (!asset) return false
    try {
      const filePath = join(getMediaDir(), asset.filename)
      if (existsSync(filePath)) unlinkSync(filePath)
    } catch (err) {
      console.error('[media:delete] file unlink failed', err)
    }
    deleteMedia(id)
    return true
  })
}
