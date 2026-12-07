import { contextBridge, ipcRenderer } from 'electron'
import { IpcChannel, type MetApi } from '@shared/ipc'

// Expose a narrow, typed API. Never expose ipcRenderer itself.
const api: MetApi = {
  openMetFile: () => ipcRenderer.invoke(IpcChannel.OpenMetFile),
  onOpenMetFileRequested: (callback) => {
    // Keep the Electron event object inside preload; expose only the application callback.
    const listener = () => callback()
    ipcRenderer.on(IpcChannel.OpenMetFileRequested, listener)
    return () => ipcRenderer.removeListener(IpcChannel.OpenMetFileRequested, listener)
  },
}

contextBridge.exposeInMainWorld('api', api)
