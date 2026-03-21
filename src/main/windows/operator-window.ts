import { app, BrowserWindow, screen, shell } from 'electron'
import { join } from 'path'

let _window: BrowserWindow | null = null

export function createOperatorWindow(): BrowserWindow {
  const workArea = screen.getPrimaryDisplay().workArea
  const width = Math.max(1280, Math.min(1680, workArea.width - 48))
  const height = Math.max(760, Math.min(980, workArea.height - 40))
  const x = workArea.x + Math.max(0, Math.round((workArea.width - width) / 2))
  const y = workArea.y + Math.max(0, Math.round((workArea.height - height) / 2))

  _window = new BrowserWindow({
    x,
    y,
    width,
    height,
    minWidth: 1200,
    minHeight: 720,
    show: false,
    autoHideMenuBar: true,
    backgroundColor: '#1F2937', // dark-ui token — no white flash on load
    title: 'ShowTime',
    webPreferences: {
      preload: join(__dirname, '../preload/operator.js'),
      sandbox: false,                // needed for better-sqlite3 access via IPC
      contextIsolation: true,
      nodeIntegration: false,        // never true — context bridge only
      webSecurity: true,
    },
  })

  _window.on('ready-to-show', () => {
    _window!.show()
    if (!app.isPackaged) _window!.webContents.openDevTools({ mode: 'detach' })
  })

  _window.webContents.setWindowOpenHandler(({ url }) => {
    // External links open in system browser, not in-app
    shell.openExternal(url)
    return { action: 'deny' }
  })

  if (!app.isPackaged && process.env['ELECTRON_RENDERER_URL']) {
    _window.loadURL(`${process.env['ELECTRON_RENDERER_URL']}/renderer/index.html`)
  } else {
    _window.loadFile(join(__dirname, '../renderer/renderer/index.html'))
  }

  return _window
}

export function getOperatorWindow(): BrowserWindow | null {
  return _window
}

export function destroyOperatorWindow(): void {
  if (_window && !_window.isDestroyed()) {
    _window.destroy()
  }
  _window = null
}
