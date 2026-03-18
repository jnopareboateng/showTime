import { useState, useRef, useCallback, useEffect } from 'react'
import { Type, Trash2, Move } from 'lucide-react'
import type { Slide, TextBlock, FontPreset, Background } from '@shared/types'

interface Props {
  slide: Slide
  onChange: (slide: Slide) => void
}

const ASPECT = 16 / 9

function makeId(): string {
  return `tb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
}

function defaultFontPreset(): FontPreset {
  return {
    id: makeId(),
    name: 'Body',
    family: 'Open Sans, Arial, sans-serif',
    size: 36,
    weight: 400,
    color: '#ffffff',
    shadow: true,
    shadowColor: 'rgba(0,0,0,0.8)',
    lineHeight: 1.4,
    letterSpacing: 0,
    alignment: 'center',
  }
}

function defaultTextBlock(): TextBlock {
  return {
    content: 'New text',
    fontPreset: defaultFontPreset(),
    position: { x: 10, y: 30, width: 80, height: 40 },
  }
}

/**
 * SlideEditorCanvas — 16:9 WYSIWYG editor for a single slide.
 * Renders the slide background and text blocks. Blocks can be selected,
 * moved, resized, and edited inline.
 */
export default function SlideEditorCanvas({ slide, onChange }: Props): JSX.Element {
  const canvasRef = useRef<HTMLDivElement>(null)
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null)
  const [dragging, setDragging] = useState<{ idx: number; startX: number; startY: number; origX: number; origY: number } | null>(null)
  const [resizing, setResizing] = useState<{ idx: number; startX: number; startY: number; origW: number; origH: number } | null>(null)
  const [editing, setEditing] = useState<number | null>(null)

  const selectedBlock = selectedIdx !== null ? slide.textBlocks[selectedIdx] ?? null : null

  // ─── Helpers ──────────────────────────────────────────────────────────

  const updateBlock = useCallback((idx: number, patch: Partial<TextBlock>) => {
    const blocks = [...slide.textBlocks]
    blocks[idx] = { ...blocks[idx]!, ...patch }
    onChange({ ...slide, textBlocks: blocks })
  }, [slide, onChange])

  const updateFont = useCallback((idx: number, patch: Partial<FontPreset>) => {
    const block = slide.textBlocks[idx]
    if (!block) return
    updateBlock(idx, { fontPreset: { ...block.fontPreset, ...patch } })
  }, [slide, updateBlock])

  const addTextBlock = useCallback(() => {
    onChange({ ...slide, textBlocks: [...slide.textBlocks, defaultTextBlock()] })
    setSelectedIdx(slide.textBlocks.length)
  }, [slide, onChange])

  const deleteBlock = useCallback((idx: number) => {
    const blocks = slide.textBlocks.filter((_, i) => i !== idx)
    onChange({ ...slide, textBlocks: blocks })
    setSelectedIdx(null)
    setEditing(null)
  }, [slide, onChange])

  // ─── Drag to move ─────────────────────────────────────────────────────

  const handleBlockMouseDown = useCallback((e: React.MouseEvent, idx: number) => {
    e.stopPropagation()
    if (editing === idx) return // don't drag while editing text
    setSelectedIdx(idx)
    const block = slide.textBlocks[idx]!
    setDragging({ idx, startX: e.clientX, startY: e.clientY, origX: block.position.x, origY: block.position.y })
  }, [slide, editing])

  const handleResizeMouseDown = useCallback((e: React.MouseEvent, idx: number) => {
    e.stopPropagation()
    e.preventDefault()
    const block = slide.textBlocks[idx]!
    setResizing({ idx, startX: e.clientX, startY: e.clientY, origW: block.position.width, origH: block.position.height })
  }, [slide])

  useEffect(() => {
    if (!dragging && !resizing) return

    const rect = canvasRef.current?.getBoundingClientRect()
    if (!rect) return

    const handleMouseMove = (e: MouseEvent) => {
      if (dragging) {
        const dx = ((e.clientX - dragging.startX) / rect.width) * 100
        const dy = ((e.clientY - dragging.startY) / rect.height) * 100
        const x = Math.max(0, Math.min(100, dragging.origX + dx))
        const y = Math.max(0, Math.min(100, dragging.origY + dy))
        const block = slide.textBlocks[dragging.idx]!
        updateBlock(dragging.idx, { position: { ...block.position, x, y } })
      }
      if (resizing) {
        const dw = ((e.clientX - resizing.startX) / rect.width) * 100
        const dh = ((e.clientY - resizing.startY) / rect.height) * 100
        const w = Math.max(10, Math.min(100, resizing.origW + dw))
        const h = Math.max(5, Math.min(100, resizing.origH + dh))
        const block = slide.textBlocks[resizing.idx]!
        updateBlock(resizing.idx, { position: { ...block.position, width: w, height: h } })
      }
    }

    const handleMouseUp = () => {
      setDragging(null)
      setResizing(null)
    }

    window.addEventListener('mousemove', handleMouseMove)
    window.addEventListener('mouseup', handleMouseUp)
    return () => {
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('mouseup', handleMouseUp)
    }
  }, [dragging, resizing, slide, updateBlock])

  // ─── Background style ─────────────────────────────────────────────────

  const bgStyle = buildBgStyle(slide.background)

  return (
    <div className="flex flex-col gap-3">
      {/* ── Toolbar ─────────────────────────────────────────────────────── */}
      <div className="flex items-center gap-2 flex-wrap">
        <button
          onClick={addTextBlock}
          className="flex items-center gap-1 px-2.5 py-1 rounded text-[11px] bg-ui-btn-bg border border-ui-btn-border text-ui-btn-text hover:bg-ui-btn-hover-bg hover:text-ui-btn-hover-text transition-colors"
        >
          <Type size={12} /> Add Text
        </button>

        {selectedBlock && selectedIdx !== null && (
          <>
            <div className="w-px h-5 bg-ui-border" />

            {/* Font family */}
            <input
              value={selectedBlock.fontPreset.family}
              onChange={e => updateFont(selectedIdx, { family: e.target.value })}
              className="h-7 w-36 rounded border border-ui-input-border bg-ui-input-bg px-2 text-[10px] text-ui-input-text"
              placeholder="Font family"
            />

            {/* Font size */}
            <input
              type="number"
              min={8}
              max={200}
              value={selectedBlock.fontPreset.size}
              onChange={e => updateFont(selectedIdx, { size: Number(e.target.value) || selectedBlock.fontPreset.size })}
              className="h-7 w-14 rounded border border-ui-input-border bg-ui-input-bg px-2 text-[10px] text-ui-input-text"
              title="Font size (pt)"
            />

            {/* Font color */}
            <input
              type="color"
              value={selectedBlock.fontPreset.color}
              onChange={e => updateFont(selectedIdx, { color: e.target.value })}
              className="h-7 w-10 rounded border border-ui-input-border bg-ui-input-bg p-1"
              title="Text color"
            />

            {/* Bold toggle */}
            <button
              onClick={() => updateFont(selectedIdx, { weight: selectedBlock.fontPreset.weight === 700 ? 400 : 700 })}
              className={`h-7 w-7 rounded border text-[11px] font-bold transition-colors ${
                selectedBlock.fontPreset.weight === 700
                  ? 'bg-ui-accent-bg border-ui-accent-border text-ui-accent-text'
                  : 'bg-ui-input-bg border-ui-input-border text-ui-input-text'
              }`}
              title="Bold"
            >
              B
            </button>

            {/* Alignment */}
            <select
              value={selectedBlock.fontPreset.alignment}
              onChange={e => updateFont(selectedIdx, { alignment: e.target.value as 'left' | 'center' | 'right' })}
              className="h-7 rounded border border-ui-input-border bg-ui-input-bg px-2 text-[10px] text-ui-input-text"
            >
              <option value="left">Left</option>
              <option value="center">Center</option>
              <option value="right">Right</option>
            </select>

            {/* Shadow toggle */}
            <label className="flex items-center gap-1 text-[10px] text-ui-input-text">
              <input
                type="checkbox"
                checked={selectedBlock.fontPreset.shadow}
                onChange={e => updateFont(selectedIdx, { shadow: e.target.checked })}
              />
              Shadow
            </label>

            <div className="w-px h-5 bg-ui-border" />

            {/* Delete block */}
            <button
              onClick={() => deleteBlock(selectedIdx)}
              className="flex items-center gap-1 px-2 py-1 rounded text-[11px] text-danger bg-ui-btn-bg border border-ui-btn-border hover:bg-danger/10 transition-colors"
            >
              <Trash2 size={12} /> Delete
            </button>
          </>
        )}
      </div>

      {/* ── Canvas ──────────────────────────────────────────────────────── */}
      <div
        ref={canvasRef}
        className="relative rounded overflow-hidden border border-ui-border cursor-crosshair select-none"
        style={{ ...bgStyle, aspectRatio: `${ASPECT}`, maxHeight: '400px' }}
        onClick={() => { setSelectedIdx(null); setEditing(null) }}
      >
        {slide.textBlocks.map((block, idx) => {
          const isSelected = selectedIdx === idx
          const isEditing = editing === idx
          const fp = block.fontPreset
          const pos = block.position

          return (
            <div
              key={idx}
              className={`absolute cursor-move ${isSelected ? 'ring-2 ring-trust ring-offset-1 ring-offset-transparent' : 'hover:ring-1 hover:ring-white/20'}`}
              style={{
                left: `${pos.x}%`,
                top: `${pos.y}%`,
                width: `${pos.width}%`,
                height: `${pos.height}%`,
              }}
              onMouseDown={e => handleBlockMouseDown(e, idx)}
              onDoubleClick={e => { e.stopPropagation(); setEditing(idx); setSelectedIdx(idx) }}
            >
              {/* Text content */}
              {isEditing ? (
                <textarea
                  autoFocus
                  value={block.content}
                  onChange={e => updateBlock(idx, { content: e.target.value })}
                  onBlur={() => setEditing(null)}
                  onKeyDown={e => { if (e.key === 'Escape') setEditing(null) }}
                  className="w-full h-full bg-transparent resize-none outline-none p-1"
                  style={{
                    color: fp.color,
                    fontSize: `${fp.size * 0.3}px`,
                    fontFamily: fp.family,
                    fontWeight: fp.weight,
                    textAlign: fp.alignment,
                    textShadow: fp.shadow ? `0 1px 3px ${fp.shadowColor}` : 'none',
                    lineHeight: fp.lineHeight,
                  }}
                  onClick={e => e.stopPropagation()}
                />
              ) : (
                <div
                  className="w-full h-full flex items-center overflow-hidden p-1 whitespace-pre-line"
                  style={{
                    color: fp.color,
                    fontSize: `${fp.size * 0.3}px`,
                    fontFamily: fp.family,
                    fontWeight: fp.weight,
                    textAlign: fp.alignment,
                    textShadow: fp.shadow ? `0 1px 3px ${fp.shadowColor}` : 'none',
                    lineHeight: fp.lineHeight,
                  }}
                >
                  {block.content}
                </div>
              )}

              {/* Resize handle */}
              {isSelected && (
                <div
                  className="absolute bottom-0 right-0 w-3 h-3 bg-trust rounded-tl cursor-se-resize"
                  onMouseDown={e => handleResizeMouseDown(e, idx)}
                />
              )}

              {/* Move indicator */}
              {isSelected && !isEditing && (
                <div className="absolute -top-5 left-0 flex items-center gap-1 text-[8px] text-trust/70 font-system-mono">
                  <Move size={8} /> drag to move · dbl-click to edit
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

function buildBgStyle(bg: Background): React.CSSProperties {
  if (bg.type === 'color') return { backgroundColor: bg.color }
  if (bg.type === 'gradient') return { background: `linear-gradient(${bg.angle}deg, ${bg.from}, ${bg.to})` }
  return { backgroundColor: '#111' }
}
