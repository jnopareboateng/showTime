import type { CSSProperties, MouseEvent } from 'react'

interface ResizeHandleProps {
  orientation: 'vertical' | 'horizontal'
  onDrag: (delta: number) => void
}

export default function ResizeHandle({ orientation, onDrag }: ResizeHandleProps): JSX.Element {
  const isVertical = orientation === 'vertical'

  const style: CSSProperties = isVertical
    ? { width: 10, cursor: 'col-resize', borderLeft: '1px solid #161b2d', borderRight: '1px solid #161b2d' }
    : { height: 10, cursor: 'row-resize', borderTop: '1px solid #161b2d', borderBottom: '1px solid #161b2d' }

  const onMouseDown = (e: MouseEvent<HTMLDivElement>): void => {
    e.preventDefault()
    let last = isVertical ? e.clientX : e.clientY

    const onMove = (evt: MouseEvent): void => {
      const current = isVertical ? evt.clientX : evt.clientY
      const delta = current - last
      last = current
      onDrag(delta)
    }

    const onUp = (): void => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }

    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }

  return (
    <div
      role="separator"
      aria-orientation={orientation}
      onMouseDown={onMouseDown}
      style={{
        ...style,
        background: '#08101d',
        flexShrink: 0,
        position: 'relative',
      }}
      onMouseEnter={e => {
        e.currentTarget.style.background = '#14243f'
      }}
      onMouseLeave={e => {
        e.currentTarget.style.background = '#08101d'
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: isVertical ? '20% 3px' : '3px 20%',
          borderRadius: 999,
          background: 'rgba(123, 154, 205, 0.2)',
        }}
      />
    </div>
  )
}
