import { ipcMain, dialog } from 'electron'
import { readFileSync } from 'fs'
import { IPC } from '@shared/ipc-channels'
import { searchSongs, getSong, createSong, updateSong, deleteSong, songExists } from '../db/song-queries'
import { getOperatorWindow } from '../windows/operator-window'
import type { Song, SongSection, SongSectionType } from '@shared/types'

export function registerSongHandlers(): void {
  ipcMain.handle(IPC.SONG_SEARCH, (_event, query: string) => searchSongs(query))

  ipcMain.handle(IPC.SONG_GET, (_event, id: string) => getSong(id))

  ipcMain.handle(IPC.SONG_CREATE, (_event, song: Song) => createSong(song))

  ipcMain.handle(IPC.SONG_UPDATE, (_event, song: Song) => updateSong(song))

  ipcMain.handle(IPC.SONG_DELETE, (_event, id: string) => { deleteSong(id); return true })

  ipcMain.handle(IPC.SONG_IMPORT, async (): Promise<{ imported: number; skipped: number; songs: Song[] }> => {
    const win = getOperatorWindow()
    const result = await dialog.showOpenDialog(win!, {
      title: 'Import Songs',
      filters: [
        { name: 'Song Files', extensions: ['txt', 'xml', 'usr', 'sng'] },
        { name: 'All Files', extensions: ['*'] },
      ],
      properties: ['openFile', 'multiSelections'],
    })

    if (result.canceled || !result.filePaths.length) {
      return { imported: 0, skipped: 0, songs: [] }
    }

    let imported = 0
    let skipped = 0
    const songs: Song[] = []

    for (const filePath of result.filePaths) {
      try {
        const content = readFileSync(filePath, 'utf-8')
        const ext = filePath.split('.').pop()?.toLowerCase() ?? ''

        let parsed: Song | null = null
        if (ext === 'xml') {
          parsed = parseOpenLyrics(content)
        } else if (ext === 'usr' || ext === 'sng') {
          parsed = parseCCLI(content)
        } else {
          parsed = parsePlainText(content)
        }

        if (!parsed) { skipped++; continue }

        if (songExists(parsed.title, parsed.artist)) {
          skipped++
          continue
        }

        const created = createSong(parsed)
        songs.push(created)
        imported++
      } catch (err) {
        console.error('[song:import]', filePath, err)
        skipped++
      }
    }

    return { imported, skipped, songs }
  })
}

// ─── Importers ──────────────────────────────────────────────────────────────

function makeId(): string {
  return `song-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

function makeSectionId(): string {
  return `sec-${Math.random().toString(36).slice(2, 8)}`
}

/**
 * Plain-text format:
 *   Line 1:        Title
 *   Line 2:        Artist (optional — if omitted, empty string)
 *   Blank line
 *   [Verse 1]      (optional section header in brackets)
 *   lyrics...
 *   blank line
 *   [Chorus]
 *   lyrics...
 */
export function parsePlainText(content: string): Song | null {
  const lines = content.replace(/\r\n/g, '\n').split('\n')
  if (!lines.length || !lines[0]?.trim()) return null

  const title = lines[0]!.trim()
  let artist = ''
  let bodyStart = 1

  // Line 2 is artist if it's non-empty and not a blank line or section header
  if (lines[1] && lines[1].trim() && !lines[1].trim().startsWith('[')) {
    artist = lines[1].trim()
    bodyStart = 2
  }

  const bodyLines = lines.slice(bodyStart)
  const arrangement = parseSections(bodyLines, 'manual')

  return {
    id: makeId(),
    title,
    artist,
    ccliNumber: '',
    copyright: '',
    importSource: 'manual',
    arrangement,
    audioAssetId: null,
    createdAt: 0,
    updatedAt: 0,
  }
}

/**
 * OpenLyrics XML format (https://openlyrics.org)
 * Minimal parser — extracts title, author, and verse/chorus blocks.
 */
export function parseOpenLyrics(xml: string): Song | null {
  const titleMatch = xml.match(/<title[^>]*>([^<]+)<\/title>/)
  if (!titleMatch) return null
  const title = titleMatch[1]!.trim()

  const authorMatch = xml.match(/<author[^>]*>([^<]+)<\/author>/)
  const artist = authorMatch ? authorMatch[1]!.trim() : ''

  const ccliMatch = xml.match(/<songbooks[^>]*>[\s\S]*?entry="(\d+)"/)
  const ccliNumber = ccliMatch ? ccliMatch[1]! : ''

  const copyrightMatch = xml.match(/<copyright[^>]*>([^<]+)<\/copyright>/)
  const copyright = copyrightMatch ? copyrightMatch[1]!.trim() : ''

  const arrangement: SongSection[] = []
  const verseRegex = /<verse\s+name="([^"]+)"[^>]*>([\s\S]*?)<\/verse>/g
  let match: RegExpExecArray | null

  while ((match = verseRegex.exec(xml)) !== null) {
    const name = match[1]!.trim()           // e.g. "v1", "c", "b"
    const verseXml = match[2]!

    // Strip XML tags, decode entities, normalise whitespace
    const raw = verseXml
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<[^>]+>/g, '')
      .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&apos;/g, "'").replace(/&quot;/g, '"')
      .trim()

    if (!raw) continue

    const { type, label } = classifyVerseName(name)
    arrangement.push({
      id: makeSectionId(),
      type,
      label,
      slides: [],   // slides generated at add-to-service time
    })
    // Attach raw lyrics via a non-type-safe property for the slide factory to use
    ;(arrangement[arrangement.length - 1] as any)._rawLyrics = raw
  }

  if (!arrangement.length) return null

  return {
    id: makeId(),
    title,
    artist,
    ccliNumber,
    copyright,
    importSource: 'openlyrics',
    arrangement,
    audioAssetId: null,
    createdAt: 0,
    updatedAt: 0,
  }
}

/**
 * CCLI SongSelect .usr / .sng format.
 * Key=value pairs followed by lyrics blocks.
 */
export function parseCCLI(content: string): Song | null {
  const lines = content.replace(/\r\n/g, '\n').split('\n')
  const meta: Record<string, string> = {}
  let bodyStart = 0

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!
    const kv = line.match(/^(\w+)=(.*)$/)
    if (kv) {
      meta[kv[1]!.toLowerCase()] = kv[2]!.trim()
    } else {
      bodyStart = i
      break
    }
  }

  const title = meta['title'] ?? meta['name'] ?? ''
  if (!title) return null

  const artist = meta['author'] ?? meta['artist'] ?? ''
  const ccliNumber = meta['cclinumber'] ?? meta['ccli'] ?? ''
  const copyright = meta['copyright'] ?? ''

  const bodyLines = lines.slice(bodyStart)
  const arrangement = parseSections(bodyLines, 'songselect')

  return {
    id: makeId(),
    title,
    artist,
    ccliNumber,
    copyright,
    importSource: 'songselect',
    arrangement,
    audioAssetId: null,
    createdAt: 0,
    updatedAt: 0,
  }
}

// ─── Helpers ────────────────────────────────────────────────────────────────

/**
 * Split raw lines into SongSections using [Header] markers.
 * If no headers found, treats the whole body as a single verse.
 */
function parseSections(lines: string[], _source: string): SongSection[] {
  const sections: SongSection[] = []
  let currentHeader: string | null = null
  let currentLines: string[] = []

  const flush = (): void => {
    const text = currentLines.join('\n').trim()
    if (!text && currentHeader === null) return
    const label = currentHeader ?? 'Verse 1'
    const { type } = classifyVerseName(label.toLowerCase())
    const section: SongSection = { id: makeSectionId(), type, label, slides: [] }
    ;(section as any)._rawLyrics = text
    sections.push(section)
    currentLines = []
    currentHeader = null
  }

  for (const line of lines) {
    const headerMatch = line.trim().match(/^\[([^\]]+)\]$/)
    if (headerMatch) {
      flush()
      currentHeader = headerMatch[1]!.trim()
    } else {
      currentLines.push(line)
    }
  }
  flush()

  return sections.filter(s => (s as any)._rawLyrics?.trim())
}

function classifyVerseName(name: string): { type: SongSectionType; label: string } {
  const n = name.toLowerCase()
  if (n.startsWith('c'))  return { type: 'chorus',     label: 'Chorus' }
  if (n.startsWith('b'))  return { type: 'bridge',     label: 'Bridge' }
  if (n.startsWith('o'))  return { type: 'outro',      label: 'Outro' }
  if (n.startsWith('p') || n.startsWith('pre')) return { type: 'pre-chorus', label: 'Pre-Chorus' }
  if (n.startsWith('t'))  return { type: 'tag',        label: 'Tag' }

  // e.g. "v1", "verse 1", "verse1", "1"
  const num = name.match(/\d+/)
  const n2 = num ? num[0] : '1'
  return { type: 'verse', label: `Verse ${n2}` }
}
