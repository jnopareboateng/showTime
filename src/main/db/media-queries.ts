import { getDb } from './index'
import type { MediaAsset, MediaType } from '@shared/types'

interface MediaRow {
  id: string
  name: string
  type: string
  filename: string
  mime_type: string
  size_bytes: number
  width: number | null
  height: number | null
  duration_ms: number | null
  tags: string
  category: string
  color_label: string | null
  notes: string
  imported_at: number
}

function rowToAsset(row: MediaRow): MediaAsset {
  return {
    id: row.id,
    name: row.name,
    type: row.type as MediaType,
    filename: row.filename,
    mimeType: row.mime_type,
    sizeBytes: row.size_bytes,
    width: row.width,
    height: row.height,
    durationMs: row.duration_ms,
    tags: JSON.parse(row.tags) as string[],
    category: row.category,
    colorLabel: row.color_label,
    notes: row.notes,
    importedAt: row.imported_at,
  }
}

export function listMedia(type?: MediaType): MediaAsset[] {
  const db = getDb()
  const rows = type
    ? (db.prepare('SELECT * FROM media_assets WHERE type = ? ORDER BY imported_at DESC').all(type) as MediaRow[])
    : (db.prepare('SELECT * FROM media_assets ORDER BY imported_at DESC').all() as MediaRow[])
  return rows.map(rowToAsset)
}

export function searchMedia(query: string, type?: MediaType): MediaAsset[] {
  const db = getDb()
  if (!query.trim()) return listMedia(type)

  try {
    const rows = type
      ? (db.prepare(`
          SELECT ma.* FROM media_assets ma
          INNER JOIN media_fts ON media_fts.id = ma.id
          WHERE media_fts MATCH ? AND ma.type = ?
          ORDER BY ma.imported_at DESC
        `).all(`${query}*`, type) as MediaRow[])
      : (db.prepare(`
          SELECT ma.* FROM media_assets ma
          INNER JOIN media_fts ON media_fts.id = ma.id
          WHERE media_fts MATCH ?
          ORDER BY ma.imported_at DESC
        `).all(`${query}*`) as MediaRow[])
    return rows.map(rowToAsset)
  } catch {
    const like = `%${query}%`
    const rows = type
      ? (db.prepare('SELECT * FROM media_assets WHERE (name LIKE ? OR tags LIKE ?) AND type = ? ORDER BY imported_at DESC').all(like, like, type) as MediaRow[])
      : (db.prepare('SELECT * FROM media_assets WHERE name LIKE ? OR tags LIKE ? ORDER BY imported_at DESC').all(like, like) as MediaRow[])
    return rows.map(rowToAsset)
  }
}

export function getMedia(id: string): MediaAsset | null {
  const db = getDb()
  const row = db.prepare('SELECT * FROM media_assets WHERE id = ?').get(id) as MediaRow | undefined
  return row ? rowToAsset(row) : null
}

export function createMedia(asset: MediaAsset): MediaAsset {
  const db = getDb()
  db.prepare(`
    INSERT INTO media_assets
      (id, name, type, filename, mime_type, size_bytes, width, height, duration_ms,
       tags, category, color_label, notes, imported_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    asset.id, asset.name, asset.type, asset.filename, asset.mimeType,
    asset.sizeBytes, asset.width, asset.height, asset.durationMs,
    JSON.stringify(asset.tags), asset.category, asset.colorLabel, asset.notes, asset.importedAt,
  )
  db.prepare('INSERT INTO media_fts (id, name, tags, category) VALUES (?, ?, ?, ?)').run(
    asset.id, asset.name, asset.tags.join(' '), asset.category,
  )
  return asset
}

export function updateMedia(asset: MediaAsset): MediaAsset {
  const db = getDb()
  db.prepare(`
    UPDATE media_assets SET name=?, tags=?, category=?, color_label=?, notes=? WHERE id=?
  `).run(asset.name, JSON.stringify(asset.tags), asset.category, asset.colorLabel, asset.notes, asset.id)
  db.prepare('DELETE FROM media_fts WHERE id = ?').run(asset.id)
  db.prepare('INSERT INTO media_fts (id, name, tags, category) VALUES (?, ?, ?, ?)').run(
    asset.id, asset.name, asset.tags.join(' '), asset.category,
  )
  return asset
}

export function deleteMedia(id: string): void {
  const db = getDb()
  db.prepare('DELETE FROM media_fts WHERE id = ?').run(id)
  db.prepare('DELETE FROM media_assets WHERE id = ?').run(id)
}

export function mediaFilenameExists(filename: string): boolean {
  const db = getDb()
  return !!db.prepare('SELECT 1 FROM media_assets WHERE filename = ?').get(filename)
}
