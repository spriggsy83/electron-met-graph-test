import { app, BrowserWindow } from 'electron'
import squirrelStartup from 'electron-squirrel-startup'
import { registerIpcHandlers } from './ipc'
import { createMainWindow } from './window'
import { installApplicationMenu } from './appMenus'

// Quit immediately when the Windows (Squirrel) installer launched us just to create or remove
// shortcuts, and when another instance is already running (it will focus its own window).
if (squirrelStartup || !app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on('second-instance', () => {
    const [win] = BrowserWindow.getAllWindows()
    if (win) {
      if (win.isMinimized()) win.restore()
      win.focus()
    }
  })

  void app.whenReady().then(() => {
    installApplicationMenu();
    registerIpcHandlers()
    createMainWindow()

    // macOS: re-create a window when the dock icon is clicked and none are open.
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createMainWindow()
    })
  })

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit()
  })
}
