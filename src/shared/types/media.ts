export type MediaType = 'image' | 'video' | 'audio'

export type MediaCategory = string // user-defined tags

export interface MediaAsset {
  id: string
  name: string
  type: MediaType
  filename: string     // filename within local asset store
  mimeType: string
  sizeBytes: number
  width: number | null   // px, null for audio
  height: number | null
  durationMs: number | null  // null for images
  tags: string[]
  category: MediaCategory
  colorLabel: string | null  // hex or null
  notes: string
  importedAt: number
}

export interface MediaImportProgress {
  id: string           // import job id
  filename: string
  pct: number          // 0–100
  done: boolean
  error: string | null
}
