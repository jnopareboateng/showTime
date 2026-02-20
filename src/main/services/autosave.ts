/**
 * Autosave service — atomic write-then-rename pattern.
 *
 * Every AUTOSAVE_INTERVAL_MS: serialise playlist → write .tmp → rename to .showtime.
 * This guarantees the .showtime file is never in a corrupt/partial-write state.
 *
 * Power-safe: if the process is killed during write, only the .tmp is lost —
 * the last successful .showtime is intact.
 */

import { writeFileSync, renameSync } from 'fs'
import { AUTOSAVE_INTERVAL_MS } from '@shared/constants'
import type { Playlist } from '@shared/types'

type GetPlaylistFn = () => { playlist: Playlist | null; filePath: string | null; isDirty: boolean }
type OnSaveFn = (filePath: string) => void

let intervalId: ReturnType<typeof setInterval> | null = null

export function startAutosave(getState: GetPlaylistFn, onSave: OnSaveFn): void {
  if (intervalId) return // already running

  intervalId = setInterval(() => {
    const { playlist, filePath, isDirty } = getState()

    if (!playlist || !filePath || !isDirty) return

    try {
      const tmpPath = filePath + '.tmp'
      const updated: Playlist = { ...playlist, updatedAt: Date.now() }
      writeFileSync(tmpPath, JSON.stringify(updated, null, 0), 'utf-8')
      renameSync(tmpPath, filePath)
      onSave(filePath)
    } catch (err) {
      console.error('[autosave] Failed to write:', err)
      // Do not crash — autosave failure is not P0, but is logged
    }
  }, AUTOSAVE_INTERVAL_MS)
}

export function stopAutosave(): void {
  if (intervalId) {
    clearInterval(intervalId)
    intervalId = null
  }
}
