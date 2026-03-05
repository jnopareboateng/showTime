import { app, BrowserWindow, shell } from 'electron'
import { join } from 'path'

let _window: BrowserWindow | null = null

export function createOperatorWindow(): BrowserWindow {
  _window = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 700,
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
