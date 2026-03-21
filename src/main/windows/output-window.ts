import { app, BrowserWindow, screen } from 'electron'
import { join } from 'path'
import { IPC } from '@shared/ipc-channels'
import type { OutputRole, DisplayProfile } from '@shared/types'

export interface OutputWindow {
  window: BrowserWindow
  role: OutputRole
  displayId: string
}

const _outputs = new Map<string, OutputWindow>()

/** Create a single output window on the given display. */
export function createOutputWindow(
  displayId: string,
  role: OutputRole,
  rotation: 0 | 90 | 180 | 270 = 0,
): BrowserWindow {
  const displays = screen.getAllDisplays()
  const display = displays.find(d => String(d.id) === displayId)

  const bounds = display?.bounds ?? { x: 0, y: 0, width: 1920, height: 1080 }

  // Swap dimensions when rotated 90° or 270°
  const swapDims = rotation === 90 || rotation === 270
  const winWidth = swapDims ? bounds.height : bounds.width
  const winHeight = swapDims ? bounds.width : bounds.height

  const win = new BrowserWindow({
    x: bounds.x,
    y: bounds.y,
    width: winWidth,
    height: winHeight,
    fullscreen: !!app.isPackaged,
    frame: false,
    transparent: false,
    backgroundColor: '#000000',  // black default — never white flash
    show: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    title: `ShowTime Output [${role}]`,
    webPreferences: {
      preload: join(__dirname, '../preload/output.js'),
      sandbox: false,
      contextIsolation: true,
      nodeIntegration: false,
      offscreen: false,           // must be on-screen for WebGL
      backgroundThrottling: false, // never throttle live output
    },
  })

  win.on('ready-to-show', () => win.show())

  // Inject rotation CSS if non-zero
  if (rotation !== 0) {
    win.webContents.once('did-finish-load', () => {
      win.webContents.insertCSS(`
        body {
          transform: rotate(${rotation}deg);
          transform-origin: center center;
          width: ${rotation === 90 || rotation === 270 ? '100vh' : '100vw'};
          height: ${rotation === 90 || rotation === 270 ? '100vw' : '100vh'};
        }
      `).catch(() => {})
    })
  }

  // Stage display uses a different HTML page
  const htmlFile = role === 'stage' ? 'stage.html' : 'index.html'

  if (!app.isPackaged && process.env['ELECTRON_RENDERER_URL']) {
    win.loadURL(`${process.env['ELECTRON_RENDERER_URL']}/output/${htmlFile}`)
  } else {
    win.loadFile(join(__dirname, `../renderer/output/${htmlFile}`))
  }

  // Keep registry clean and notify operator when output closes.
  win.on('closed', () => {
    _outputs.delete(displayId)
    // Notify operator window so it can exit LIVE mode
    const payload = { role, displayId }
    const allWindows = BrowserWindow.getAllWindows()
    for (const w of allWindows) {
      if (!w.isDestroyed() && w.webContents && !w.webContents.isDestroyed()) {
        try { w.webContents.send(IPC.OUTPUT_WINDOW_CLOSED, payload) } catch { /* ignore */ }
      }
    }
  })

  _outputs.set(displayId, { window: win, role, displayId })
  return win
}

export function getOutputWindow(displayId: string): OutputWindow | undefined {
  return _outputs.get(displayId)
}

export function getAllOutputWindows(): OutputWindow[] {
  // Prune stale entries eagerly; prevents "Object has been destroyed" on IPC send.
  for (const [id, out] of _outputs) {
    if (out.window.isDestroyed() || out.window.webContents.isDestroyed()) {
      _outputs.delete(id)
    }
  }
  return Array.from(_outputs.values())
}

export function destroyOutputWindow(displayId: string): void {
  const entry = _outputs.get(displayId)
  if (entry && !entry.window.isDestroyed()) {
    entry.window.destroy()
  }
  _outputs.delete(displayId)
}

export function destroyAllOutputWindows(): void {
  for (const entry of _outputs.values()) {
    if (!entry.window.isDestroyed()) entry.window.destroy()
  }
  _outputs.clear()
}

/** Apply a saved display profile — creates output windows accordingly. */
export function applyDisplayProfile(profile: DisplayProfile): void {
  destroyAllOutputWindows()
  for (const assignment of profile.assignments) {
    if (assignment.role !== 'unassigned') {
      createOutputWindow(assignment.displayId, assignment.role, assignment.rotation)
    }
  }
}
