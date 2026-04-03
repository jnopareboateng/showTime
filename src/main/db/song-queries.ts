import { getDb } from './index'
import type { Slide, Song, SongSection, CommunityLyricsDraft } from '@shared/types'
import { chunkLyricsLines, normalizeLyrics } from '@shared/lyrics-utils'

interface SongRow {
  id: string
  title: string
  artist: string
  ccli_number: string
  copyright: string
  import_source: Song['importSource']
  data: string
  created_at: number
  updated_at: number
}

const DEFAULT_LINES_PER_SLIDE = 4

function parseSong(row: SongRow): Song {
  const parsed = JSON.parse(row.data) as Song
  return {
    ...parsed,
    id: row.id,
    title: row.title,
    artist: row.artist,
    ccliNumber: row.ccli_number,
    copyright: row.copyright,
    importSource: row.import_source,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export function listSongs(query = '', limit = 50): Song[] {
  const db = getDb()
  const q = query.trim()
  const rows = q
    ? (db
        .prepare(
          `
          SELECT id, title, artist, ccli_number, copyright, import_source, data, created_at, updated_at
          FROM songs
          WHERE title LIKE ? OR artist LIKE ? OR data LIKE ?
          ORDER BY updated_at DESC
          LIMIT ?
        `,
        )
        .all(`%${q}%`, `%${q}%`, `%${q}%`, limit) as SongRow[])
    : (db
        .prepare(
          `
          SELECT id, title, artist, ccli_number, copyright, import_source, data, created_at, updated_at
          FROM songs
          ORDER BY updated_at DESC
          LIMIT ?
        `,
        )
        .all(limit) as SongRow[])

  return rows.map(parseSong)
}

export function getSongById(id: string): Song | null {
  const db = getDb()
  const row = db
    .prepare(
      `
      SELECT id, title, artist, ccli_number, copyright, import_source, data, created_at, updated_at
      FROM songs
      WHERE id = ?
    `,
    )
    .get(id) as SongRow | undefined

  return row ? parseSong(row) : null
}

export function upsertSong(song: Song): Song {
  const db = getDb()
  const now = Date.now()
  const createdAt = song.createdAt || now
  const updatedAt = now
  const normalized: Song = {
    ...song,
    createdAt,
    updatedAt,
  }

  db.prepare(
    `
    INSERT OR REPLACE INTO songs (
      id, title, artist, ccli_number, copyright, import_source, data, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `,
  ).run(
    normalized.id,
    normalized.title,
    normalized.artist,
    normalized.ccliNumber,
    normalized.copyright,
    normalized.importSource,
    JSON.stringify(normalized),
    createdAt,
    updatedAt,
  )

  return normalized
}

export function deleteSong(id: string): boolean {
  const db = getDb()
  const result = db.prepare('DELETE FROM songs WHERE id = ?').run(id)
  return result.changes > 0
}

function createSlidesFromLyrics(
  lyrics: string,
  linesPerSlide: number,
  options?: {
    bodyFontScale?: number
  },
): Slide[] {
  const bodyFontScale = options?.bodyFontScale ?? 1
  const slides = chunkLyricsLines(normalizeLyrics(lyrics), linesPerSlide).map((content, index) => ({
    id: `song-${index + 1}-${crypto.randomUUID()}`,
    background: { type: 'color' as const, color: '#000000' },
    textBlocks: [
      {
        content,
        fontPreset: {
          id: 'default-body',
          name: 'Default Body',
          family: 'Open Sans, Arial, sans-serif',
          size: Math.round(72 * bodyFontScale),
          weight: 400 as const,
          color: '#FFFFFF',
          shadow: true,
          shadowColor: '#00000088',
          lineHeight: 1.3,
          letterSpacing: 0,
          alignment: 'center' as const,
        },
        purpose: 'body' as const,
        position: { x: 5, y: 15, width: 90, height: 70 },
      },
    ],
    notes: '',
    transition: 'fade' as const,
    transitionMs: 300,
  }))

  return slides.length
    ? slides
    : [
        {
          id: `song-empty-${crypto.randomUUID()}`,
          background: { type: 'color', color: '#000000' },
          textBlocks: [],
          notes: '',
          transition: 'fade',
          transitionMs: 300,
        },
      ]
}

export function saveCommunityDraftAsSong(
  draft: CommunityLyricsDraft,
  linesPerSlide = DEFAULT_LINES_PER_SLIDE,
  options?: {
    bodyFontScale?: number
  },
): Song {
  const normalizedTitle = draft.title.trim()
  const normalizedArtist = draft.artist.trim()
  const normalizedCcli = draft.ccliNumber.trim()
  const normalizedCopyright = draft.copyright.trim()
  const normalizedLyrics = normalizeLyrics(draft.lyrics)

  if (!normalizedTitle) throw new Error('Song title is required')
  if (!normalizedLyrics) throw new Error('Lyrics content is required')

  const slides = createSlidesFromLyrics(normalizedLyrics, linesPerSlide, options)
  const section: SongSection = {
    id: crypto.randomUUID(),
    type: 'verse',
    label: 'Verse 1',
    slides,
  }

  const now = Date.now()
  const song: Song = {
    id: crypto.randomUUID(),
    title: normalizedTitle,
    artist: normalizedArtist,
    ccliNumber: normalizedCcli,
    copyright: normalizedCopyright,
    arrangement: [section],
    importSource: 'community',
    createdAt: now,
    updatedAt: now,
  }

  return upsertSong(song)
}
