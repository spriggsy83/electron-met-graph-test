import { readFile } from 'node:fs/promises'
import { basename } from 'node:path'
import { BrowserWindow, dialog, ipcMain } from 'electron'
import { IpcChannel, type OpenMetFileResult } from '@shared/ipc'
import { MetParseError, parseMet } from '../services/metParser'

export function registerFileHandlers(): void {
  ipcMain.handle(IpcChannel.OpenMetFile, async (event): Promise<OpenMetFileResult> => {
    const parent = BrowserWindow.fromWebContents(event.sender) ?? undefined
    const options: Electron.OpenDialogOptions = {
      title: 'Open weather file',
      properties: ['openFile'],
      filters: [
        { name: 'MET weather files', extensions: ['met'] },
        { name: 'All files', extensions: ['*'] },
      ],
    }
    const { canceled, filePaths } = parent
      ? await dialog.showOpenDialog(parent, options)
      : await dialog.showOpenDialog(options)
    if (canceled || filePaths.length === 0) return { status: 'cancelled' }

    const filePath = filePaths[0]
    try {
      const climatology = parseMet(await readFile(filePath, 'utf8'))
      return { status: 'ok', fileName: basename(filePath), climatology }
    } catch (err) {
      const message =
        err instanceof MetParseError ? err.message : `Could not read the file: ${String(err)}`
      return { status: 'error', message }
    }
  })
}
