import { getDb } from './index'
import type { Song } from '@shared/types'

interface SongRow {
  id: string
  title: string
  artist: string
  ccli_number: string
  copyright: string
  import_source: string
  data: string
  created_at: number
  updated_at: number
}

function rowToSong(row: SongRow): Song {
  return JSON.parse(row.data) as Song
}

export function searchSongs(query: string, limit = 50): Song[] {
  const db = getDb()
  if (!query.trim()) {
    const rows = db.prepare(
      'SELECT data FROM songs ORDER BY updated_at DESC LIMIT ?'
    ).all(limit) as SongRow[]
    return rows.map(rowToSong)
  }

  // FTS5 search — fall back to LIKE if FTS index not yet synced
  try {
    const rows = db.prepare(`
      SELECT s.data FROM songs_fts f
      JOIN songs s ON s.rowid = f.rowid
      WHERE songs_fts MATCH ?
      ORDER BY rank
      LIMIT ?
    `).all(query.trim() + '*', limit) as SongRow[]
    return rows.map(rowToSong)
  } catch {
    const like = `%${query}%`
    const rows = db.prepare(
      'SELECT data FROM songs WHERE title LIKE ? OR artist LIKE ? ORDER BY title LIMIT ?'
    ).all(like, like, limit) as SongRow[]
    return rows.map(rowToSong)
  }
}

export function getSong(id: string): Song | null {
  const db = getDb()
  const row = db.prepare('SELECT data FROM songs WHERE id = ?').get(id) as SongRow | undefined
  return row ? rowToSong(row) : null
}

export function createSong(song: Song): Song {
  const db = getDb()
  const now = Date.now()
  const full: Song = { ...song, createdAt: now, updatedAt: now }

  db.prepare(`
    INSERT INTO songs (id, title, artist, ccli_number, copyright, import_source, data, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    full.id, full.title, full.artist,
    full.ccliNumber, full.copyright, full.importSource,
    JSON.stringify(full), now, now,
  )

  // Sync FTS5
  db.prepare(`INSERT INTO songs_fts (rowid, id, title, artist) VALUES (last_insert_rowid(), ?, ?, ?)`).run(
    full.id, full.title, full.artist,
  )

  return full
}

export function updateSong(song: Song): Song {
  const db = getDb()
  const now = Date.now()
  const full: Song = { ...song, updatedAt: now }

  db.prepare(`
    UPDATE songs SET title=?, artist=?, ccli_number=?, copyright=?,
    import_source=?, data=?, updated_at=? WHERE id=?
  `).run(
    full.title, full.artist, full.ccliNumber, full.copyright,
    full.importSource, JSON.stringify(full), now, full.id,
  )

  // Rebuild FTS entry
  const rowid = (db.prepare('SELECT rowid FROM songs WHERE id=?').get(full.id) as { rowid: number } | undefined)?.rowid
  if (rowid) {
    db.prepare('DELETE FROM songs_fts WHERE rowid=?').run(rowid)
    db.prepare('INSERT INTO songs_fts (rowid, id, title, artist) VALUES (?, ?, ?, ?)').run(
      rowid, full.id, full.title, full.artist,
    )
  }

  return full
}

export function deleteSong(id: string): void {
  const db = getDb()
  const rowid = (db.prepare('SELECT rowid FROM songs WHERE id=?').get(id) as { rowid: number } | undefined)?.rowid
  if (rowid) db.prepare('DELETE FROM songs_fts WHERE rowid=?').run(rowid)
  db.prepare('DELETE FROM songs WHERE id=?').run(id)
}

/** Returns true if a song with the same title+artist already exists. */
export function songExists(title: string, artist: string): boolean {
  const db = getDb()
  const row = db.prepare(
    'SELECT 1 FROM songs WHERE LOWER(title)=LOWER(?) AND LOWER(artist)=LOWER(?)'
  ).get(title, artist)
  return row !== undefined
}
