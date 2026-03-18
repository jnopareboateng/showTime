import { useEffect, useState } from 'react'
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { usePlaylistStore } from '../../stores/playlist-store'
import { useMediaStore } from '../../stores/media-store'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import PlaylistItem from './PlaylistItem'
import type { Background, MediaAsset } from '@shared/types'

interface Props {
  compact?: boolean
}

export default function PlaylistPanel({ compact = false }: Props): JSX.Element {
  const playlist        = usePlaylistStore(s => s.playlist)
  const activeItemIndex = usePlaylistStore(s => s.activeItemIndex)
  const setActiveItem   = usePlaylistStore(s => s.setActiveItem)
  const reorderItems    = usePlaylistStore(s => s.reorderItems)
  const updatePlaylist  = usePlaylistStore(s => s.updatePlaylist)
  const isDirty         = usePlaylistStore(s => s.isDirty)
  const mediaAssets     = useMediaStore(s => s.assets)
  const [isEditingName, setIsEditingName] = useState(false)
  const [nameDraft, setNameDraft] = useState('')

  useEffect(() => {
    if (!playlist) return
    setNameDraft(playlist.name)
  }, [playlist?.name])

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const commitName = (): void => {
    if (!playlist) return
    const trimmed = nameDraft.trim()
    if (!trimmed) {
      setNameDraft(playlist.name)
      setIsEditingName(false)
      return
    }
    if (trimmed !== playlist.name) {
      updatePlaylist({ name: trimmed })
    }
    setIsEditingName(false)
  }

  const cancelNameEdit = (): void => {
    if (!playlist) return
    setNameDraft(playlist.name)
    setIsEditingName(false)
  }

  const handleDragEnd = (event: DragEndEvent): void => {
    if (!playlist) return
    const { active, over } = event
    if (!over || active.id === over.id) return
    const fromIndex = playlist.items.findIndex(item => item.id === active.id)
    const toIndex = playlist.items.findIndex(item => item.id === over.id)
    if (fromIndex < 0 || toIndex < 0) return
    reorderItems(fromIndex, toIndex)
  }

  const handleMediaDropOnItem = async (assetId: string, itemId: string): Promise<void> => {
    if (!playlist) return

    const localAsset = mediaAssets.find(a => a.id === assetId)
    const asset: MediaAsset | undefined = localAsset ?? (await window.api.media.list()).find(a => a.id === assetId)
    if (!asset) return
    if (asset.type !== 'image' && asset.type !== 'video') return

    const background: Background = asset.type === 'image'
      ? { type: 'image', assetId: asset.id, fit: 'cover' }
      : { type: 'video', assetId: asset.id, loop: true, muted: true }

    const index = playlist.items.findIndex(i => i.id === itemId)
    if (index < 0) return
    const target = playlist.items[index]
    if (!target) return

    const updatedItem = {
      ...target,
      slides: target.slides.map(slide => ({ ...slide, background })),
      ...(('themeOverride' in target && target.themeOverride)
        ? {
            themeOverride: {
              ...target.themeOverride,
              background,
            },
          }
        : {}),
    }

    const items = [...playlist.items]
    items[index] = updatedItem
    updatePlaylist({ items })
  }

  const handleMediaDropOnList = (assetId: string): void => {
    if (!playlist) return
    const active = playlist.items[activeItemIndex]
    if (!active) return
    void handleMediaDropOnItem(assetId, active.id)
  }

  if (!playlist) {
    return (
      <div className="h-full flex flex-col items-center justify-center gap-4 p-6">
        {/* Empty state icon */}
        <div
          className="w-14 h-14 rounded-2xl flex items-center justify-center"
          style={{ background: 'var(--ui-card-bg)', border: '1px solid var(--ui-card-border)' }}
        >
          <span style={{ fontSize: '22px', color: 'var(--ui-card-muted)' }}>☰</span>
        </div>
        <div className="text-center">
          <p className="text-sm font-medium mb-1" style={{ color: 'var(--ui-card-text)' }}>No playlist open</p>
          <p className="text-[10px]" style={{ color: 'var(--ui-card-muted)' }}>Create or open a service order</p>
        </div>
        <Button
          onClick={async () => {
            const p = await window.api.playlist.new()
            usePlaylistStore.getState().setPlaylist(p)
          }}
          className="px-4"
        >
          New Playlist
        </Button>
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      {!compact ? (
        <div
          className="flex-shrink-0 px-3 py-3"
          style={{ borderBottom: '1px solid var(--ui-border)' }}
        >
          {/* Section label */}
          <p
            className="text-[8px] font-semibold tracking-[0.25em] uppercase mb-1.5"
            style={{ color: 'var(--ui-card-muted)', fontFamily: "'SF Mono', Menlo, monospace" }}
          >
            Service Order
          </p>
          {/* Playlist name + dirty indicator */}
          <div className="flex items-center gap-2">
            {isEditingName ? (
              <Input
                value={nameDraft}
                onChange={e => setNameDraft(e.target.value)}
                onBlur={commitName}
                onKeyDown={e => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    commitName()
                  } else if (e.key === 'Escape') {
                    e.preventDefault()
                    cancelNameEdit()
                  }
                }}
                autoFocus
                className="h-7 flex-1 text-sm font-semibold"
                aria-label="Playlist name"
              />
            ) : (
              <button
                type="button"
                onClick={() => setIsEditingName(true)}
                className="text-sm font-semibold truncate flex-1 text-left transition-colors"
                style={{ color: 'var(--ui-card-text)' }}
                title="Click to rename playlist"
              >
                {playlist.name}
              </button>
            )}
            {isDirty && (
              <div
                className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                style={{ background: '#F59E0B' }}
                title="Unsaved changes"
              />
            )}
          </div>
          {/* Item count */}
          <p
            className="text-[10px] mt-0.5"
            style={{ color: 'var(--ui-card-muted)', fontFamily: "'SF Mono', Menlo, monospace" }}
          >
            {playlist.items.length} {playlist.items.length === 1 ? 'item' : 'items'}
          </p>
        </div>
      ) : (
        /* Compact header — LIVE mode */
        <div
          className="flex-shrink-0 px-3 py-2"
          style={{ borderBottom: '1px solid var(--ui-border)' }}
        >
          <p
            className="text-[8px] font-semibold tracking-[0.2em] uppercase"
            style={{ color: 'var(--ui-card-muted)', fontFamily: "'SF Mono', Menlo, monospace" }}
          >
            Service Order
          </p>
        </div>
      )}

      {/* Items list */}
      <ul
        className="flex-1 overflow-y-auto"
        role="listbox"
        aria-label="Playlist items"
        onDragOver={e => {
          if (e.dataTransfer.types.includes('application/x-showtime-media-id')) {
            e.preventDefault()
            e.dataTransfer.dropEffect = 'copy'
          }
        }}
        onDrop={e => {
          const assetId = e.dataTransfer.getData('application/x-showtime-media-id')
          if (!assetId) return
          e.preventDefault()
          handleMediaDropOnList(assetId)
        }}
      >
        {playlist.items.length === 0 ? (
          <li className="px-4 py-8 text-center">
            <p
              className="text-xs"
              style={{ color: 'var(--ui-card-muted)' }}
            >
              Empty — add songs or Bible verses
            </p>
          </li>
        ) : (
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={playlist.items.map(item => item.id)} strategy={verticalListSortingStrategy}>
              {playlist.items.map((item, idx) => (
                <PlaylistItem
                  key={item.id}
                  item={item}
                  index={idx}
                  isActive={idx === activeItemIndex}
                  compact={compact}
                  onSelect={() => setActiveItem(idx)}
                  onMediaDrop={(assetId, droppedItemId) => { void handleMediaDropOnItem(assetId, droppedItemId) }}
                />
              ))}
            </SortableContext>
          </DndContext>
        )}
      </ul>
    </div>
  )
}

