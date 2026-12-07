import { Menu, app, BrowserWindow } from 'electron'
import { IpcChannel } from '@shared/ipc'

export function installApplicationMenu(): void {
  const template: Electron.MenuItemConstructorOptions[] = []
  if (process.platform === 'darwin') {
    template.push({ role: 'appMenu' })
  }
  template.push({
    label: 'File',
    submenu: [
      {
        label: 'Open .met file...',
        accelerator: 'CmdOrCtrl+O',
        click: () => {
          const window = BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0]
          // React owns file-loading state, so ask its window to run the same flow as the toolbar.
          window?.webContents.send(IpcChannel.OpenMetFileRequested)
        },
      },
      { type: 'separator' },
      {
        label: process.platform === 'darwin' ? 'Close Window' : 'Exit',
        accelerator: process.platform === 'darwin' ? 'Cmd+W' : 'Alt+F4',
        click: () => {
          if (process.platform === 'darwin') {
            BrowserWindow.getFocusedWindow()?.close()
          } else {
            app.quit()
          }
        },
      },
    ],
  })

  const menu = Menu.buildFromTemplate(template)
  Menu.setApplicationMenu(menu)
}
