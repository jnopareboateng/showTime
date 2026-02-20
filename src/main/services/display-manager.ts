/**
 * DisplayManager — monitors screen attach/detach events and handles reconnection.
 *
 * PRD requirement: "Display disconnect: logged, output continues on other screens,
 * reconnection automatic."
 */

import { screen } from 'electron'
import { DISPLAY_RECONNECT_INTERVAL_MS } from '@shared/constants'
import {
  getAllOutputWindows,
  destroyOutputWindow,
} from '../windows/output-window'

let reconnectTimerId: ReturnType<typeof setInterval> | null = null

export function initDisplayManager(): void {
  screen.on('display-removed', (_, removedDisplay) => {
    const id = String(removedDisplay.id)
    console.log(`[DisplayManager] Display removed: ${id}`)

    // Don't destroy output window immediately — reconnection may be imminent
    // The window will become invisible/black on disconnect, which is acceptable
    startReconnectWatch(id)
  })

  screen.on('display-added', (_, addedDisplay) => {
    const id = String(addedDisplay.id)
    console.log(`[DisplayManager] Display added: ${id}`)
    stopReconnectWatch()

    // Check if we had an output window for this display
    const existing = getAllOutputWindows().find(o => o.displayId === id)
    if (!existing) return

    // Reconnect: move existing window back to the display
    const win = existing.window
    if (!win.isDestroyed()) {
      win.setPosition(addedDisplay.bounds.x, addedDisplay.bounds.y)
    }
  })
}

function startReconnectWatch(displayId: string): void {
  if (reconnectTimerId) return

  let attempts = 0
  reconnectTimerId = setInterval(() => {
    attempts++
    const displays = screen.getAllDisplays()
    const found = displays.find(d => String(d.id) === displayId)

    if (found) {
      console.log(`[DisplayManager] Display ${displayId} reconnected after ${attempts} attempt(s)`)
      stopReconnectWatch()
    }

    // Give up after 60 attempts (2 minutes) — log and clean up
    if (attempts >= 60) {
      console.warn(`[DisplayManager] Display ${displayId} did not reconnect — giving up`)
      destroyOutputWindow(displayId)
      stopReconnectWatch()
    }
  }, DISPLAY_RECONNECT_INTERVAL_MS)
}

function stopReconnectWatch(): void {
  if (reconnectTimerId) {
    clearInterval(reconnectTimerId)
    reconnectTimerId = null
  }
}
