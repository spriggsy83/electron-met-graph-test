import { join } from 'node:path'
import { BrowserWindow, shell } from 'electron'

export function createMainWindow(): BrowserWindow {
  const win = new BrowserWindow({
    width: 1280,
    height: 600,
    minWidth: 800,
    minHeight: 400,
    show: false, // shown on ready-to-show to avoid a white flash
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      // Security defaults, stated explicitly so nobody loosens them by accident.
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  })

  win.once('ready-to-show', () => win.show())

  // The app never opens new windows; external links go to the user's browser.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) void shell.openExternal(url)
    return { action: 'deny' }
  })

  // Block in-window navigation away from the app itself.
  const devUrl = process.env['ELECTRON_RENDERER_URL']
  win.webContents.on('will-navigate', (event, url) => {
    if (!devUrl || !url.startsWith(devUrl)) event.preventDefault()
  })

  if (devUrl) {
    void win.loadURL(devUrl) // dev server with hot reload
  } else {
    void win.loadFile(join(__dirname, '../renderer/index.html'))
  }
  return win
}
