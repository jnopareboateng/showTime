import { useEffect, useState, useCallback, type ReactNode } from 'react'
import { LayoutList, ImageIcon, Video, Music2, X, Trash2 } from 'lucide-react'
import { useMediaStore } from '../../stores/media-store'
import { Button } from '../ui/button'
import type { MediaAsset, MediaType } from '@shared/types'

const TYPE_FILTERS: { id: MediaType | 'all'; label: string; icon: ReactNode }[] = [
  { id: 'all', label: 'All', icon: <LayoutList size={11} /> },
  { id: 'image', label: 'Images', icon: <ImageIcon size={11} /> },
  { id: 'video', label: 'Video', icon: <Video size={11} /> },
  { id: 'audio', label: 'Audio', icon: <Music2 size={11} /> },
]

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function formatDuration(ms: number | null): string {
  if (!ms) return ''
  const s = Math.round(ms / 1000)
  const m = Math.floor(s / 60)
  const rem = s % 60
  return `${m}:${String(rem).padStart(2, '0')}`
}

/** Lazy-loaded thumbnail for an image asset */
function ImageThumb({ asset }: { asset: MediaAsset }): JSX.Element {
  const [src, setSrc] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    window.api.media.thumbnail(asset.id).then(data => {
      if (!cancelled && data) setSrc(data)
    }).catch(() => { /* ignore */ })
    return () => { cancelled = true }
  }, [asset.id])

  if (src) {
    return (
      <img
        src={src}
        alt={asset.name}
        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
      />
    )
  }
  return <ImageIcon size={22} className="text-[#2a2a3e]" />
}

/** Single asset card in the grid */
function AssetCard({
  asset,
  isSelected,
  onClick,
}: {
  asset: MediaAsset
  isSelected: boolean
  onClick: () => void
}): JSX.Element {
  const icon = asset.type === 'audio' ? <Music2 size={24} /> : asset.type === 'video' ? <Video size={24} /> : null

  return (
    <button
      onClick={onClick}
      draggable={asset.type === 'image' || asset.type === 'video'}
      onDragStart={e => {
        e.dataTransfer.setData('application/x-showtime-media-id', asset.id)
        e.dataTransfer.effectAllowed = 'copy'
      }}
      className="flex flex-col rounded overflow-hidden text-left transition-all"
      style={{
        background: isSelected ? 'rgba(37,99,235,0.12)' : 'var(--ui-card-bg)',
        border: `1px solid ${isSelected ? 'rgba(37,99,235,0.6)' : 'var(--ui-card-border)'}`,
        outline: 'none',
      }}
      onMouseEnter={e => { if (!isSelected) (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--ui-input-border)' }}
      onMouseLeave={e => { if (!isSelected) (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--ui-card-border)' }}
    >
      {/* Thumbnail area */}
      <div
        className="flex items-center justify-center flex-shrink-0"
        style={{ width: '100%', height: '72px', background: 'var(--ui-toolbar)', overflow: 'hidden' }}
      >
        {asset.type === 'image' ? (
          <ImageThumb asset={asset} />
        ) : (
          <span className="text-[#2a2a3e]">{icon}</span>
        )}
      </div>

      {/* Name + meta */}
      <div style={{ padding: '5px 6px 6px' }}>
        <p
          className="truncate"
          style={{ fontSize: '10px', color: isSelected ? 'var(--ui-input-text)' : 'var(--ui-card-text)', fontWeight: isSelected ? 500 : 400 }}
          title={asset.name}
        >
          {asset.name}
        </p>
        <p style={{ fontSize: '9px', color: 'var(--ui-card-muted)', fontFamily: "'SF Mono', Menlo, monospace", marginTop: '1px' }}>
          {formatBytes(asset.sizeBytes)}
          {asset.durationMs ? ` · ${formatDuration(asset.durationMs)}` : ''}
          {asset.width && asset.height ? ` · ${asset.width}×${asset.height}` : ''}
        </p>
      </div>
    </button>
  )
}

export default function MediaLibrary(): JSX.Element {
  const assets = useMediaStore(s => s.assets)
  const filter = useMediaStore(s => s.filter)
  const query = useMediaStore(s => s.query)
  const loading = useMediaStore(s => s.loading)
  const importMsg = useMediaStore(s => s.importMsg)
  const importMsgLevel = useMediaStore(s => s.importMsgLevel)
  const setFilter = useMediaStore(s => s.setFilter)
  const setQuery = useMediaStore(s => s.setQuery)
  const load = useMediaStore(s => s.load)
  const importFiles = useMediaStore(s => s.importFiles)
  const deleteAsset = useMediaStore(s => s.deleteAsset)

  const [selected, setSelected] = useState<MediaAsset | null>(null)

  // Load on mount
  useEffect(() => { void load() }, [load])

  const filtered = query.trim()
    ? assets.filter(a =>
      a.name.toLowerCase().includes(query.toLowerCase()) ||
      a.tags.some(t => t.toLowerCase().includes(query.toLowerCase()))
    )
    : assets

  const handleDelete = useCallback(async (asset: MediaAsset) => {
    await deleteAsset(asset.id)
    if (selected?.id === asset.id) setSelected(null)
  }, [deleteAsset, selected])

  return (
    <div className="h-full flex" style={{ overflow: 'hidden' }}>

      {/* ── Left: library ────────────────────────────────────────────────── */}
      <div
        className="flex flex-col"
        style={{ width: '250px', flexShrink: 0, borderRight: '1px solid #1a1a26', overflow: 'hidden' }}
      >
        {/* Search + import */}
        <div style={{ padding: '12px 12px 8px', flexShrink: 0, display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <input
            type="text"
            placeholder="Search media…"
            value={query}
            onChange={e => setQuery(e.target.value)}
            className="w-full px-3 py-2 rounded text-sm"
            style={{ background: 'var(--ui-input-bg)', border: '1px solid var(--ui-input-border)', color: 'var(--ui-input-text)', outline: 'none' }}
            onFocus={e => { (e.target as HTMLInputElement).style.borderColor = 'var(--ui-input-focus)' }}
            onBlur={e => { (e.target as HTMLInputElement).style.borderColor = 'var(--ui-input-border)' }}
          />
          <div className="flex items-center gap-2">
            <Button variant="ghost" className="flex-1 py-1" onClick={() => void importFiles()}>
              Import…
            </Button>
            {importMsg && (
              <span
                title={importMsg}
                style={{
                  fontSize: '10px',
                  color: importMsgLevel === 'warn' ? '#F59E0B' : '#10B981',
                  fontFamily: "'SF Mono', Menlo, monospace",
                }}
              >
                {importMsg}
              </span>
            )}
          </div>
        </div>

        {/* Type filter tabs */}
        <div className="flex items-center gap-1 overflow-auto px-3 pb-2" style={{ flexShrink: 0 }}>
          {TYPE_FILTERS.map(f => {
            const active = filter === f.id
            return (
              <button
                key={f.id}
                onClick={() => setFilter(f.id)}
                className="flex items-center gap-1 px-2 py-1 rounded text-[10px] transition-all"
                style={{
                  background: active ? 'rgba(37,99,235,0.15)' : 'transparent',
                  color: active ? '#6090f0' : '#3a3a52',
                  border: `1px solid ${active ? 'rgba(37,99,235,0.4)' : 'transparent'}`,
                  fontFamily: "'SF Mono', Menlo, monospace",
                }}
              >
                <span style={{ fontSize: '11px' }}>{f.icon}</span>
                {f.label}
              </button>
            )
          })}
          <div style={{ flex: 1 }} />
          <span style={{ fontSize: '9px', color: '#2e2e40', fontFamily: "'SF Mono', Menlo, monospace" }}>
            {filtered.length}
          </span>
        </div>

        {/* Grid */}
        <div className="flex-1 overflow-y-auto px-3 pb-3">
          {loading && (
            <p style={{ fontSize: '11px', color: '#3a3a52', textAlign: 'center', padding: '16px 0' }}>Loading…</p>
          )}
          {!loading && filtered.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full gap-3 px-4">
              <LayoutList size={28} className="text-obs-950" />
              <p style={{ fontSize: '11px', color: '#2e2e40', textAlign: 'center' }}>
                No media yet. Use Import… to add images, video, or audio.
              </p>
            </div>
          )}
          {!loading && filtered.length > 0 && (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, 1fr)',
                gap: '6px',
                paddingTop: '4px',
              }}
            >
              {filtered.map(asset => (
                <AssetCard
                  key={asset.id}
                  asset={asset}
                  isSelected={selected?.id === asset.id}
                  onClick={() => setSelected(selected?.id === asset.id ? null : asset)}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── Right: asset detail ───────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {!selected ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-3 p-6">
            <LayoutList size={32} className="text-obs-950" />
            <p style={{ fontSize: '12px', color: '#2e2e40', textAlign: 'center' }}>
              Select a file to preview
            </p>
          </div>
        ) : (
          <AssetDetail
            asset={selected}
            onDelete={() => void handleDelete(selected)}
          />
        )}
      </div>
    </div>
  )
}

function AssetDetail({ asset, onDelete }: { asset: MediaAsset; onDelete: () => void }): JSX.Element {
  const [thumb, setThumb] = useState<string | null>(null)

  useEffect(() => {
    setThumb(null)
    if (asset.type === 'image') {
      window.api.media.thumbnail(asset.id).then(data => {
        if (data) setThumb(data)
      }).catch(() => { /* ignore */ })
    }
  }, [asset.id, asset.type])

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Preview */}
      <div
        className="flex-shrink-0 flex items-center justify-center"
        style={{ height: '160px', background: 'var(--ui-toolbar)', borderBottom: '1px solid var(--ui-border)' }}
      >
        {asset.type === 'image' && thumb ? (
          <img src={thumb} alt={asset.name} style={{ maxHeight: '100%', maxWidth: '100%', objectFit: 'contain' }} />
        ) : (
          <span style={{ fontSize: '48px', color: '#1e1e2e' }}>
            {asset.type === 'audio' ? <Music2 size={48} /> : asset.type === 'video' ? <Video size={48} /> : <ImageIcon size={48} />}
          </span>
        )}
      </div>

      {/* Meta */}
      <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3">
        <div>
          <p style={{ fontSize: '15px', color: '#c0c0d8', fontWeight: 600 }}>{asset.name}</p>
          <p style={{ fontSize: '11px', color: '#4a4a62', marginTop: '2px' }}>{asset.mimeType}</p>
        </div>

        <div className="flex flex-col gap-1">
          <MetaRow label="Type" value={asset.type} />
          <MetaRow label="Size" value={formatBytes(asset.sizeBytes)} />
          {asset.width && asset.height && (
            <MetaRow label="Dimensions" value={`${asset.width} × ${asset.height} px`} />
          )}
          {asset.durationMs && (
            <MetaRow label="Duration" value={formatDuration(asset.durationMs)} />
          )}
          <MetaRow label="File" value={asset.filename} />
          <MetaRow label="Imported" value={new Date(asset.importedAt).toLocaleDateString()} />
        </div>

        {asset.tags.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {asset.tags.map(tag => (
              <span
                key={tag}
                style={{
                  fontSize: '9px',
                  padding: '2px 6px',
                  borderRadius: '3px',
                  background: 'rgba(37,99,235,0.1)',
                  color: '#4060a0',
                  fontFamily: "'SF Mono', Menlo, monospace",
                }}
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        <Button
          variant="ghost"
          className="mt-auto"
          onClick={onDelete}
          style={{ color: '#EF4444', alignSelf: 'flex-start' }}
        >
          <Trash2 size={12} /> Delete
        </Button>
      </div>
    </div>
  )
}

function MetaRow({ label, value }: { label: string; value: string }): JSX.Element {
  return (
    <div className="flex items-baseline gap-2">
      <span style={{ fontSize: '9px', color: '#3a3a52', fontFamily: "'SF Mono', Menlo, monospace", width: '64px', flexShrink: 0, textTransform: 'uppercase', letterSpacing: '0.1em' }}>
        {label}
      </span>
      <span style={{ fontSize: '11px', color: '#6060a0' }}>{value}</span>
    </div>
  )
}
