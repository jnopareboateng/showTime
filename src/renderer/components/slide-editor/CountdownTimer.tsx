import { useState, useEffect, useCallback } from 'react'
import { Timer, Play, Pause, RotateCcw } from 'lucide-react'

/**
 * CountdownTimer — presenter countdown timer.
 * Visible in the transport bar area. Counts down from a configurable
 * duration and shows a visual alert when time is up.
 */
export default function CountdownTimer(): JSX.Element {
  const [totalSeconds, setTotalSeconds] = useState(300) // default 5 min
  const [remaining, setRemaining] = useState(300)
  const [running, setRunning] = useState(false)
  const [editing, setEditing] = useState(false)

  useEffect(() => {
    if (!running || remaining <= 0) return
    const id = setInterval(() => {
      setRemaining(r => {
        if (r <= 1) { setRunning(false); return 0 }
        return r - 1
      })
    }, 1000)
    return () => clearInterval(id)
  }, [running, remaining])

  const toggle = useCallback(() => {
    if (remaining <= 0) { setRemaining(totalSeconds); setRunning(true) }
    else setRunning(r => !r)
  }, [remaining, totalSeconds])

  const reset = useCallback(() => {
    setRunning(false)
    setRemaining(totalSeconds)
  }, [totalSeconds])

  const handleDurationChange = (val: string): void => {
    const parts = val.split(':')
    const mins = parseInt(parts[0] ?? '0', 10) || 0
    const secs = parseInt(parts[1] ?? '0', 10) || 0
    const total = mins * 60 + secs
    setTotalSeconds(total)
    if (!running) setRemaining(total)
  }

  const mins = Math.floor(remaining / 60)
  const secs = remaining % 60
  const display = `${mins}:${String(secs).padStart(2, '0')}`
  const isWarning = remaining <= 30 && remaining > 0
  const isExpired = remaining <= 0

  return (
    <div className="flex items-center gap-2 px-3 h-full border-l border-obs-1000">
      <Timer size={13} className={isExpired ? 'text-danger' : isWarning ? 'text-preview' : 'text-obs-600'} />

      {editing ? (
        <input
          autoFocus
          defaultValue={`${Math.floor(totalSeconds / 60)}:${String(totalSeconds % 60).padStart(2, '0')}`}
          onBlur={e => { handleDurationChange(e.target.value); setEditing(false) }}
          onKeyDown={e => { if (e.key === 'Enter') { handleDurationChange((e.target as HTMLInputElement).value); setEditing(false) } }}
          className="w-12 text-center text-xs bg-ui-input-bg border border-ui-input-border text-ui-input-text rounded font-system-mono"
          placeholder="5:00"
        />
      ) : (
        <button
          onClick={() => { if (!running) setEditing(true) }}
          className={`text-sm font-system-mono tabular-nums font-semibold ${
            isExpired ? 'text-danger animate-pulse' : isWarning ? 'text-preview' : 'text-obs-100'
          }`}
          title="Click to set duration"
        >
          {display}
        </button>
      )}

      <button onClick={toggle} className="p-0.5 text-obs-600 hover:text-obs-100 transition-colors" title={running ? 'Pause' : 'Start'}>
        {running ? <Pause size={12} /> : <Play size={12} />}
      </button>
      <button onClick={reset} className="p-0.5 text-obs-600 hover:text-obs-100 transition-colors" title="Reset">
        <RotateCcw size={12} />
      </button>
    </div>
  )
}
