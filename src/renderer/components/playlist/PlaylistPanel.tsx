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
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import PlaylistItem from './PlaylistItem'

interface Props {
  compact?: boolean
}

export default function PlaylistPanel({ compact = false }: Props): JSX.Element {
  const playlist = usePlaylistStore(s => s.playlist)
  const activeItemIndex = usePlaylistStore(s => s.activeItemIndex)
  const setActiveItem = usePlaylistStore(s => s.setActiveItem)
  const reorderItems = usePlaylistStore(s => s.reorderItems)
  const updatePlaylist = usePlaylistStore(s => s.updatePlaylist)
  const isDirty = usePlaylistStore(s => s.isDirty)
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

  if (!playlist) {
    return (
      <div className="h-full flex flex-col">
        <div className="flex-shrink-0 px-3 py-3" style={{ borderBottom: '1px solid #1a1a26' }}>
          <p
            className="text-[8px] font-semibold tracking-[0.25em] uppercase mb-1.5"
            style={{ color: '#3a3a52', fontFamily: "'SF Mono', Menlo, monospace" }}
          >
            Service Order
          </p>
          <h2 className="text-sm font-semibold" style={{ color: '#c4d4ef' }}>
            Playlist
          </h2>
        </div>

        <div className="flex-1 flex flex-col items-center justify-center gap-4 px-5 text-center">
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center"
            style={{
              background: 'rgba(11, 18, 33, 0.82)',
              border: '1px solid rgba(54, 77, 114, 0.26)',
              color: '#4f6387',
            }}
          >
            <span style={{ fontSize: '20px', lineHeight: 1 }}>|||</span>
          </div>
          <div>
            <p className="text-[13px] font-semibold" style={{ color: '#dce8ff' }}>
              No playlist open
            </p>
            <p className="mt-2 text-[11px] leading-5" style={{ color: '#7390bc' }}>
              Create or open a service order to start building the queue.
            </p>
          </div>
          <div className="grid gap-2 w-full">
            <Button
              onClick={async () => {
                const p = await window.api.playlist.new()
                usePlaylistStore.getState().setPlaylist(p)
              }}
              className="h-10 w-full text-[13px]"
            >
              New Service
            </Button>
            <Button
              variant="ghost"
              onClick={async () => {
                const p = await window.api.playlist.open()
                if (p) usePlaylistStore.getState().setPlaylist(p)
              }}
              className="h-10 w-full text-[13px]"
            >
              Open Service
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col">
      {!compact ? (
        <div className="flex-shrink-0 px-3 py-3" style={{ borderBottom: '1px solid #1a1a26' }}>
          <p
            className="text-[8px] font-semibold tracking-[0.25em] uppercase mb-1.5"
            style={{ color: '#3a3a52', fontFamily: "'SF Mono', Menlo, monospace" }}
          >
            Service Order
          </p>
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
                className="text-sm font-semibold text-[#c0c0d8] truncate flex-1 text-left hover:text-white"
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
          <p
            className="text-[10px] mt-0.5"
            style={{ color: '#3a3a52', fontFamily: "'SF Mono', Menlo, monospace" }}
          >
            {playlist.items.length} {playlist.items.length === 1 ? 'item' : 'items'}
          </p>
        </div>
      ) : (
        <div className="flex-shrink-0 px-3 py-2" style={{ borderBottom: '1px solid #1a1a26' }}>
          <p
            className="text-[8px] font-semibold tracking-[0.2em] uppercase"
            style={{ color: '#3a3a52', fontFamily: "'SF Mono', Menlo, monospace" }}
          >
            Service Order
          </p>
        </div>
      )}

      <ul className="flex-1 overflow-y-auto" role="listbox" aria-label="Playlist items">
        {playlist.items.length === 0 ? (
          <li className="px-4 py-8 text-center">
            <p className="text-xs" style={{ color: '#3a3a52' }}>
              Empty - add songs or Bible verses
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
                  onRemove={() => usePlaylistStore.getState().removeItem(idx)}
                />
              ))}
            </SortableContext>
          </DndContext>
        )}
      </ul>
    </div>
  )
}
