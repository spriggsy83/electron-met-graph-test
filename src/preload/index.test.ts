import { beforeEach, describe, expect, it, vi } from 'vitest'
import { IpcChannel, type MetApi } from '@shared/ipc'

const mocks = vi.hoisted(() => ({
  exposeInMainWorld: vi.fn(),
  invoke: vi.fn(),
  on: vi.fn(),
  removeListener: vi.fn(),
}))

vi.mock('electron', () => ({
  contextBridge: { exposeInMainWorld: mocks.exposeInMainWorld },
  ipcRenderer: {
    invoke: mocks.invoke,
    on: mocks.on,
    removeListener: mocks.removeListener,
  },
}))

import './index'

function getApi(): MetApi {
  const api = mocks.exposeInMainWorld.mock.calls[0]?.[1] as MetApi | undefined
  if (!api) throw new Error('Preload API was not exposed')
  return api
}

const api = getApi()

describe('preload API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('invokes the open-file IPC handler', async () => {
    const result = { status: 'cancelled' as const }
    mocks.invoke.mockResolvedValue(result)

    await expect(api.openMetFile()).resolves.toBe(result)
    expect(mocks.invoke).toHaveBeenCalledWith(IpcChannel.OpenMetFile)
  })
  it('subscribes to open requests and removes the listener on cleanup', () => {
    const callback = vi.fn()
    const removeListener = api.onOpenMetFileRequested(callback)
    const listener = mocks.on.mock.calls[0][1] as () => void

    expect(mocks.on).toHaveBeenCalledWith(IpcChannel.OpenMetFileRequested, listener)
    listener()
    expect(callback).toHaveBeenCalledOnce()

    removeListener()
    expect(mocks.removeListener).toHaveBeenCalledWith(IpcChannel.OpenMetFileRequested, listener)
  })
})
