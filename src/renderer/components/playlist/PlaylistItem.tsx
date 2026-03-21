import { CSS } from '@dnd-kit/utilities'
import { useSortable } from '@dnd-kit/sortable'
import type { PlaylistItem as PlaylistItemType } from '@shared/types'

interface Props {
  item: PlaylistItemType
  index: number
  isActive: boolean
  compact: boolean
  onSelect: () => void
  onRemove?: () => void
}

/** Type badge colors — inline style for precision */
const TYPE_CONFIG: Record<string, { label: string; bg: string; color: string }> = {
  song:         { label: 'Song',  bg: 'rgba(147,51,234,0.12)',  color: '#c084fc' },
  bible:        { label: 'Scripture', bg: 'rgba(37,99,235,0.12)',   color: '#60a5fa' },
  media:        { label: 'Media', bg: 'rgba(245,158,11,0.12)',  color: '#fbbf24' },
  blank:        { label: 'Blank', bg: 'rgba(75,85,99,0.15)',    color: '#94a3b8' },
  custom:       { label: 'Slide', bg: 'rgba(20,184,166,0.12)',  color: '#2dd4bf' },
  timer:        { label: 'Timer', bg: 'rgba(249,115,22,0.12)',  color: '#fb923c' },
  announcement: { label: 'Notice',  bg: 'rgba(34,197,94,0.12)',   color: '#4ade80' },
}

export default function PlaylistItemComponent({
  item, index, isActive, compact, onSelect, onRemove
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
      aria-selected={isActive}
      onClick={onSelect}
      {...attributes}
      {...listeners}
      className={`group relative flex items-center gap-3 cursor-pointer transition-all duration-100 ${isDragging ? 'z-50 shadow-2xl' : 'z-auto'}`}
      style={{
        ...dragStyle,
        padding: compact ? '7px 12px' : '9px 14px',
        borderLeft: `3px solid ${isOver ? '#10B981' : isActive ? '#2563EB' : 'transparent'}`,
        backgroundColor: isOver
          ? 'rgba(16,185,129,0.1)'
          : isActive
            ? 'rgba(37,99,235,0.06)'
            : 'transparent',
        opacity: isDragging ? 0.6 : 1,
      }}
      onMouseEnter={e => {
        if (!isActive) {
          (e.currentTarget as HTMLLIElement).style.backgroundColor = 'rgba(255,255,255,0.02)'
          ;(e.currentTarget as HTMLLIElement).style.borderLeftColor = 'rgba(255,255,255,0.05)'
        }
      }}
      onMouseLeave={e => {
        if (!isActive) {
          (e.currentTarget as HTMLLIElement).style.backgroundColor = 'transparent'
          ;(e.currentTarget as HTMLLIElement).style.borderLeftColor = 'transparent'
        }
      }}
    >
      <div 
        className="w-3 h-5 flex items-center justify-center text-[#3a3a52] group-hover:text-[#9090aa] cursor-grab active:cursor-grabbing"
      >
        ⋮⋮
      </div>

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
        {typeof item.label === 'string' ? item.label.replace(/^#+\s*/, '') : item.label}
      </span>

      {/* Slide count pill */}
      {!compact && (
        <span
          className="flex-shrink-0 text-[10px] px-1.5 py-0.5 rounded font-black"
          style={{
            fontFamily: "'SF Mono', Menlo, monospace",
            background: 'rgba(148, 163, 184, 0.05)',
            border: '1px solid rgba(148, 163, 184, 0.1)',
            color: '#475569',
          }}
        >
          {slideCount}
        </span>
      )}

      {/* Delete button (shows on hover) */}
      {onRemove && (
        <button
          onClick={(e) => {
            e.stopPropagation()
            onRemove()
          }}
          className="w-6 h-6 flex items-center justify-center rounded-lg opacity-0 hover:bg-red-500/20 text-red-400 group-hover:opacity-100 absolute right-2 transition-all bg-[#080d15]"
          title="Remove item"
        >
          ✕
        </button>
      )}
    </li>
  )
}
