import { contextBridge, ipcRenderer } from 'electron'
import { IpcChannel, type MetApi } from '@shared/ipc'

// Expose a narrow, typed API. Never expose ipcRenderer itself.
const api: MetApi = {
  openMetFile: () => ipcRenderer.invoke(IpcChannel.OpenMetFile)
}

contextBridge.exposeInMainWorld('api', api)
