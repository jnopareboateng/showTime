import { CSS } from '@dnd-kit/utilities'
import { useSortable } from '@dnd-kit/sortable'
import type { PlaylistItem as PlaylistItemType } from '@shared/types'

interface Props {
  item: PlaylistItemType
  index: number
  isActive: boolean
  compact: boolean
  onSelect: () => void
}

/** Type badge colors — inline style for precision */
const TYPE_CONFIG: Record<string, { label: string; bg: string; color: string }> = {
  song:         { label: 'Song',  bg: 'rgba(147,51,234,0.18)',  color: '#c084fc' },
  bible:        { label: 'Bible', bg: 'rgba(37,99,235,0.18)',   color: '#93c5fd' },
  media:        { label: 'Media', bg: 'rgba(245,158,11,0.18)',  color: '#fcd34d' },
  blank:        { label: 'Blank', bg: 'rgba(75,85,99,0.25)',    color: '#9ca3af' },
  custom:       { label: 'Slide', bg: 'rgba(20,184,166,0.18)',  color: '#5eead4' },
  timer:        { label: 'Timer', bg: 'rgba(249,115,22,0.18)',  color: '#fb923c' },
  announcement: { label: 'Ann.',  bg: 'rgba(34,197,94,0.18)',   color: '#86efac' },
}

export default function PlaylistItemComponent({
  item, index, isActive, compact, onSelect,
}: Props): JSX.Element {
  const cfg        = TYPE_CONFIG[item.type] ?? TYPE_CONFIG['custom']!
  const slideCount = item.slides.length
  const { attributes, listeners, setNodeRef, transform, transition, isDragging, isOver } = useSortable({ id: item.id })

  const dragStyle: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  return (
    <li
      ref={setNodeRef}
      role="option"
      aria-selected={isActive}
      onClick={onSelect}
      className="flex items-center gap-2.5 cursor-pointer transition-all duration-100"
      style={{
        ...dragStyle,
        padding: compact ? '8px 12px' : '10px 12px',
        borderLeft: `2px solid ${isOver ? '#10B981' : isActive ? '#2563EB' : 'transparent'}`,
        background: isOver
          ? 'rgba(16,185,129,0.12)'
          : isActive
            ? 'rgba(37,99,235,0.08)'
            : 'transparent',
        opacity: isDragging ? 0.45 : 1,
      }}
      onMouseEnter={e => {
        if (!isActive) {
          (e.currentTarget as HTMLLIElement).style.background = 'rgba(255,255,255,0.03)'
          ;(e.currentTarget as HTMLLIElement).style.borderLeftColor = '#2a2a3e'
        }
      }}
      onMouseLeave={e => {
        if (!isActive) {
          (e.currentTarget as HTMLLIElement).style.background = 'transparent'
          ;(e.currentTarget as HTMLLIElement).style.borderLeftColor = 'transparent'
        }
      }}
    >
      <button
        type="button"
        aria-label={`Drag ${item.label}`}
        {...attributes}
        {...listeners}
        onClick={e => e.stopPropagation()}
        className="w-3 h-5 flex items-center justify-center text-[#3a3a52] hover:text-[#9090aa] cursor-grab active:cursor-grabbing"
        title="Drag to reorder"
      >
        ⋮⋮
      </button>

      {/* Index number */}
      <span
        className="flex-shrink-0 w-5 text-right text-[10px]"
        style={{
          fontFamily: "'SF Mono', Menlo, monospace",
          color: isActive ? '#4a6a9e' : '#2e2e42',
        }}
      >
        {String(index + 1).padStart(2, '0')}
      </span>

      {/* Type badge — pill */}
      <span
        className="flex-shrink-0 text-[9px] font-semibold px-2 py-0.5 rounded-full"
        style={{ background: cfg.bg, color: cfg.color }}
      >
        {cfg.label}
      </span>

      {/* Label */}
      <span
        className="flex-1 text-[13px] truncate"
        style={{
          color: isActive ? '#e8e8f0' : '#9090aa',
          fontWeight: isActive ? 500 : 400,
        }}
      >
        {item.label}
      </span>

      {/* Slide count pill */}
      {!compact && (
        <span
          className="flex-shrink-0 text-[9px] px-1.5 py-0.5 rounded-full"
          style={{
            fontFamily: "'SF Mono', Menlo, monospace",
            background: '#14141f',
            border: '1px solid #2a2a3e',
            color: '#3a3a52',
          }}
        >
          {slideCount}
        </span>
      )}
    </li>
  )
}
