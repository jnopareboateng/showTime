import { app, BrowserWindow, protocol, net, screen } from 'electron'
import { join } from 'path'
import { initDb, closeDb } from './db/index'
import { createOperatorWindow, destroyOperatorWindow } from './windows/operator-window'
import { createOutputWindow, destroyAllOutputWindows } from './windows/output-window'
import { registerBibleHandlers } from './ipc/bible-handlers'
import { registerDisplayHandlers, registerF11Fullscreen } from './ipc/display-handlers'
import { registerPlaylistHandlers } from './ipc/playlist-handlers'
import { registerSettingsHandlers } from './ipc/settings-handlers'
import { registerSongHandlers } from './ipc/song-handlers'
import { registerMediaHandlers } from './ipc/media-handlers'

// Register custom media:// protocol so the renderer can play local audio/video
// without needing file:// access (blocked by webSecurity: true).
// Must be called before app.whenReady().
protocol.registerSchemesAsPrivileged([
  { scheme: 'media', privileges: { secure: true, supportFetchAPI: true, stream: true } },
])

// Prevent GPU acceleration issues — keep explicit for now, revisit in perf pass
app.commandLine.appendSwitch('enable-gpu-rasterization')
app.commandLine.appendSwitch('ignore-gpu-blacklist')

// Single instance lock — prevent two ShowTime processes competing for DB
if (!app.requestSingleInstanceLock()) {
  app.quit()
  process.exit(0)
}

app.on('second-instance', () => {
  // Focus existing window if user tries to open a second instance
  const wins = BrowserWindow.getAllWindows()
  const main = wins.find(w => !w.isDestroyed())
  if (main) {
    if (main.isMinimized()) main.restore()
    main.focus()
  }
})

app.whenReady().then(() => {
  // Set app user model id for Windows (ignored on other platforms)
  if (process.platform === 'win32') {
    app.setAppUserModelId('com.showtime.app')
  }

  // Serve local media files via media://local/<filename>
  const mediaDir = join(app.getPath('userData'), 'media')
  protocol.handle('media', (request) => {
    const filename = decodeURIComponent(new URL(request.url).pathname.replace(/^\//, ''))
    return net.fetch(`file://${join(mediaDir, filename).replace(/\\/g, '/')}`)
  })

  // Initialise database (creates schema on first launch)
  initDb()

  // Register all IPC handlers before creating windows
  registerBibleHandlers()
  registerDisplayHandlers()
  registerPlaylistHandlers()
  registerSettingsHandlers()
  registerSongHandlers()
  registerMediaHandlers()

  // Create main operator window
  createOperatorWindow()
  registerF11Fullscreen()

  // Auto-create output window on startup.
  // Prefer a secondary display; fall back to primary if only one screen.
  const displays = screen.getAllDisplays()
  const primary  = screen.getPrimaryDisplay()
  const target   = displays.find(d => d.id !== primary.id) ?? primary
  createOutputWindow(String(target.id), 'live')

  // Open DevTools on F12 in development
  if (!app.isPackaged) {
    app.on('browser-window-created', (_, window) => {
      window.webContents.on('before-input-event', (_, input) => {
        if (input.key === 'F12') window.webContents.openDevTools()
      })
    })
  }
})

app.on('window-all-closed', () => {
  // On macOS keep process alive until explicit quit
  if (process.platform !== 'darwin') app.quit()
})

app.on('activate', () => {
  // macOS: re-open if no windows
  if (BrowserWindow.getAllWindows().length === 0) {
    createOperatorWindow()
  }
})

app.on('before-quit', () => {
  destroyAllOutputWindows()
  destroyOperatorWindow()
  closeDb()
})
