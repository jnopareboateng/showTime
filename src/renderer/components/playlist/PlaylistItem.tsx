import { useState } from 'react'
import { CSS } from '@dnd-kit/utilities'
import { useSortable } from '@dnd-kit/sortable'
import { GripVertical } from 'lucide-react'
import type { PlaylistItem as PlaylistItemType } from '@shared/types'

interface Props {
  item: PlaylistItemType
  index: number
  isActive: boolean
  compact: boolean
  onSelect: () => void
  onMediaDrop?: (assetId: string, itemId: string) => void
}

/** Type badge colors — inline style for precision */
const TYPE_CONFIG: Record<string, { label: string; bg: string; color: string }> = {
  song:         { label: 'Song',  bg: 'var(--ui-type-song-bg)',         color: 'var(--ui-type-song-text)' },
  bible:        { label: 'Bible', bg: 'var(--ui-type-bible-bg)',        color: 'var(--ui-type-bible-text)' },
  media:        { label: 'Media', bg: 'var(--ui-type-media-bg)',        color: 'var(--ui-type-media-text)' },
  blank:        { label: 'Blank', bg: 'var(--ui-type-blank-bg)',        color: 'var(--ui-type-blank-text)' },
  custom:       { label: 'Slide', bg: 'var(--ui-type-custom-bg)',       color: 'var(--ui-type-custom-text)' },
  timer:        { label: 'Timer', bg: 'var(--ui-type-timer-bg)',        color: 'var(--ui-type-timer-text)' },
  announcement: { label: 'Ann.',  bg: 'var(--ui-type-announcement-bg)', color: 'var(--ui-type-announcement-text)' },
}

export default function PlaylistItemComponent({
  item, index, isActive, compact, onSelect, onMediaDrop,
}: Props): JSX.Element {
  const cfg        = TYPE_CONFIG[item.type] ?? TYPE_CONFIG['custom']!
  const slideCount = item.slides.length
  const { attributes, listeners, setNodeRef, transform, transition, isDragging, isOver } = useSortable({ id: item.id })
  const [mediaDragOver, setMediaDragOver] = useState(false)

  const dragStyle: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  const isHighlighted = mediaDragOver || isOver
  const borderColor = isHighlighted ? 'border-l-live' : isActive ? 'border-l-trust' : 'border-l-transparent'
  const bgClass = isHighlighted
    ? 'bg-live/10'
    : isActive
      ? 'bg-trust/[0.08]'
      : 'bg-transparent hover:bg-ui-panel-2 hover:border-l-ui-border'

  return (
    <li
      ref={setNodeRef}
      role="option"
      aria-selected={isActive}
      onClick={onSelect}
      className={`flex items-center gap-2.5 cursor-pointer transition-all duration-100 border-l-2 ${borderColor} ${bgClass} ${compact ? 'py-2 px-3' : 'py-2.5 px-3'}`}
      style={{ ...dragStyle, opacity: isDragging ? 0.45 : 1 }}
      onDragEnter={e => {
        if (e.dataTransfer.types.includes('application/x-showtime-media-id')) {
          setMediaDragOver(true)
        }
      }}
      onDragOver={e => {
        if (e.dataTransfer.types.includes('application/x-showtime-media-id')) {
          e.preventDefault()
          e.dataTransfer.dropEffect = 'copy'
        }
      }}
      onDragLeave={() => setMediaDragOver(false)}
      onDrop={e => {
        setMediaDragOver(false)
        const assetId = e.dataTransfer.getData('application/x-showtime-media-id')
        if (!assetId || !onMediaDrop) return
        e.preventDefault()
        onMediaDrop(assetId, item.id)
      }}
    >
      <button
        type="button"
        aria-label={`Drag ${item.label}`}
        {...attributes}
        {...listeners}
        onClick={e => e.stopPropagation()}
        className="w-3 h-5 flex items-center justify-center cursor-grab active:cursor-grabbing text-ui-card-muted"
        title="Drag to reorder"
      >
        <GripVertical size={12} />
      </button>

      {/* Index number */}
      <span className={`shrink-0 w-5 text-right text-[10px] font-system-mono ${isActive ? 'text-[#4a6a9e]' : 'text-ui-card-muted'}`}>
        {String(index + 1).padStart(2, '0')}
      </span>

      {/* Type badge — pill */}
      <span
        className="shrink-0 text-[9px] font-semibold px-2 py-0.5 rounded-full"
        style={{ background: cfg.bg, color: cfg.color }}
      >
        {cfg.label}
      </span>

      {/* Label */}
      <span className={`flex-1 text-[13px] truncate ${isActive ? 'text-ui-input-text font-medium' : 'text-ui-card-text'}`}>
        {item.label}
      </span>

      {/* Slide count pill */}
      {!compact && (
        <span className="shrink-0 text-[9px] px-1.5 py-0.5 rounded-full font-system-mono bg-ui-card-bg border border-ui-card-border text-ui-card-muted">
          {slideCount}
        </span>
      )}
    </li>
  )
}
