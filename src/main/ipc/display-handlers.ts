import { ipcMain, screen } from 'electron'
import { IPC } from '@shared/ipc-channels'
import { getDb } from '../db/index'
import {
  createOutputWindow,
  destroyAllOutputWindows,
  getAllOutputWindows,
  applyDisplayProfile,
} from '../windows/output-window'
import { getOperatorWindow } from '../windows/operator-window'
import type { DisplayInfo, DisplayProfile, OutputAssignment, OutputSlidePayload } from '@shared/types'

let lastLiveSlidePayload: OutputSlidePayload | null = null
let lastOutputCommand: string | null = null

function replayLatestOutputState(window: Electron.BrowserWindow): void {
  const sendLatestState = (): void => {
    if (window.isDestroyed()) return

    if (lastOutputCommand) {
      window.webContents.send(lastOutputCommand)
      return
    }

    if (lastLiveSlidePayload) {
      window.webContents.send(IPC.OUTPUT_SHOW_SLIDE, lastLiveSlidePayload)
    }
  }

  if (window.webContents.isLoadingMainFrame()) {
    window.webContents.once('did-finish-load', sendLatestState)
    return
  }

  sendLatestState()
}

function ensureLiveOutputWindow(): void {
  const hasLiveWindow = getAllOutputWindows().some(w => w.role === 'live')
  if (hasLiveWindow) return

  const displays = screen.getAllDisplays()
  if (!displays.length) return

  const target = displays.find(d => d.id !== screen.getPrimaryDisplay().id) ?? displays[0]
  if (!target) return
  const window = createOutputWindow(String(target.id), 'live')
  replayLatestOutputState(window)
}

export function registerDisplayHandlers(): void {
  ipcMain.handle(IPC.DISPLAY_LIST, (): DisplayInfo[] => {
    return screen.getAllDisplays().map(d => ({
      id: String(d.id),
      label: d.label || `Display ${d.id}`,
      width: d.size.width,
      height: d.size.height,
      scaleFactor: d.scaleFactor,
      isPrimary: d.id === screen.getPrimaryDisplay().id,
      bounds: d.bounds,
    }))
  })

  ipcMain.handle(IPC.DISPLAY_ASSIGN, (_event, assignment: OutputAssignment) => {
    destroyAllOutputWindows()
    if (assignment.role !== 'unassigned') {
      const window = createOutputWindow(assignment.displayId, assignment.role)
      if (assignment.role === 'live') {
        replayLatestOutputState(window)
      }
    }
    return true
  })

  ipcMain.handle(IPC.DISPLAY_PROFILE_SAVE, (_event, profile: DisplayProfile) => {
    const db = getDb()
    db.prepare(`
      INSERT OR REPLACE INTO display_profiles (id, name, data, created_at)
      VALUES (?, ?, ?, ?)
    `).run(profile.id, profile.name, JSON.stringify(profile), profile.createdAt)
    return true
  })

  ipcMain.handle(IPC.DISPLAY_PROFILE_LOAD, (_event, profileId: string) => {
    const db = getDb()
    const row = db.prepare('SELECT data FROM display_profiles WHERE id = ?').get(profileId) as
      | { data: string }
      | undefined
    if (!row) return null
    const profile = JSON.parse(row.data) as DisplayProfile
    applyDisplayProfile(profile)
    return profile
  })

  ipcMain.handle(IPC.DISPLAY_PROFILE_LIST, (): DisplayProfile[] => {
    const db = getDb()
    const rows = db.prepare('SELECT data FROM display_profiles ORDER BY created_at DESC').all() as
      Array<{ data: string }>
    return rows.map(r => JSON.parse(r.data) as DisplayProfile)
  })

  ipcMain.handle(IPC.OUTPUT_SHOW_SLIDE, (_event, payload: OutputSlidePayload) => {
    lastLiveSlidePayload = payload
    lastOutputCommand = null
    ensureLiveOutputWindow()
    const start = Date.now()
    const outputs = getAllOutputWindows()
    for (const out of outputs) {
      if (out.role === payload.role || payload.role === 'live') {
        out.window.webContents.send(IPC.OUTPUT_SHOW_SLIDE, payload)
      }
    }
    const elapsed = Date.now() - start
    if (elapsed > 100) {
      console.warn(`[output:show-slide] IPC dispatch took ${elapsed}ms - target < 100ms`)
    }
    return true
  })

  const broadcastToAll = (channel: string) => {
    lastOutputCommand = channel
    ensureLiveOutputWindow()
    for (const out of getAllOutputWindows()) {
      out.window.webContents.send(channel)
    }
  }

  ipcMain.handle(IPC.OUTPUT_BLACKOUT, () => { broadcastToAll(IPC.OUTPUT_BLACKOUT); return true })
  ipcMain.handle(IPC.OUTPUT_WHITE,    () => { broadcastToAll(IPC.OUTPUT_WHITE); return true })
  ipcMain.handle(IPC.OUTPUT_LOGO,     () => { broadcastToAll(IPC.OUTPUT_LOGO); return true })
  ipcMain.handle(IPC.OUTPUT_CLEAR,    () => { broadcastToAll(IPC.OUTPUT_CLEAR); return true })

  screen.on('display-added', () => pushDisplayChanged())
  screen.on('display-removed', () => pushDisplayChanged())
  screen.on('display-metrics-changed', () => pushDisplayChanged())
}

function pushDisplayChanged(): void {
  const win = getOperatorWindow()
  if (win && !win.isDestroyed()) {
    win.webContents.send(IPC.DISPLAY_CHANGED)
  }
}
