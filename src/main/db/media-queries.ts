import { getDb } from './index'
import type { MediaAsset } from '@shared/types'

interface MediaAssetRow {
  id: string
  name: string
  type: MediaAsset['type']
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

function parseAsset(row: MediaAssetRow): MediaAsset {
  return {
    id: row.id,
    name: row.name,
    type: row.type,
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

export function listMediaAssets(query = ''): MediaAsset[] {
  const db = getDb()
  const q = query.trim()
  const rows = q
    ? db.prepare(`
        SELECT id, name, type, filename, mime_type, size_bytes, width, height, duration_ms, tags, category, color_label, notes, imported_at
        FROM media_assets
        WHERE name LIKE ? OR tags LIKE ? OR category LIKE ?
        ORDER BY imported_at DESC
      `).all(`%${q}%`, `%${q}%`, `%${q}%`) as MediaAssetRow[]
    : db.prepare(`
        SELECT id, name, type, filename, mime_type, size_bytes, width, height, duration_ms, tags, category, color_label, notes, imported_at
        FROM media_assets
        ORDER BY imported_at DESC
      `).all() as MediaAssetRow[]

  return rows.map(parseAsset)
}

export function insertMediaAsset(asset: MediaAsset): MediaAsset {
  const db = getDb()
  db.prepare(`
    INSERT OR REPLACE INTO media_assets (
      id, name, type, filename, mime_type, size_bytes, width, height, duration_ms, tags, category, color_label, notes, imported_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    asset.id,
    asset.name,
    asset.type,
    asset.filename,
    asset.mimeType,
    asset.sizeBytes,
    asset.width,
    asset.height,
    asset.durationMs,
    JSON.stringify(asset.tags),
    asset.category,
    asset.colorLabel,
    asset.notes,
    asset.importedAt,
  )

  return asset
}

export function getMediaAsset(id: string): MediaAsset | null {
  const db = getDb()
  const row = db.prepare(`
    SELECT id, name, type, filename, mime_type, size_bytes, width, height, duration_ms, tags, category, color_label, notes, imported_at
    FROM media_assets
    WHERE id = ?
  `).get(id) as MediaAssetRow | undefined

  return row ? parseAsset(row) : null
}

export function deleteMediaAsset(id: string): boolean {
  const db = getDb()
  const result = db.prepare('DELETE FROM media_assets WHERE id = ?').run(id)
  return result.changes > 0
}
