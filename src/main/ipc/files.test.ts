import { beforeEach, describe, expect, it, vi } from 'vitest'
import { join } from 'node:path'
import { IpcChannel } from '@shared/ipc'

const mocks = vi.hoisted(() => ({
  readFile: vi.fn(),
  showOpenDialog: vi.fn(),
  fromWebContents: vi.fn(),
  handle: vi.fn(),
}))

vi.mock('node:fs/promises', () => ({ readFile: mocks.readFile }))
vi.mock('electron', () => ({
  BrowserWindow: { fromWebContents: mocks.fromWebContents },
  dialog: { showOpenDialog: mocks.showOpenDialog },
  ipcMain: { handle: mocks.handle },
}))

import { registerFileHandlers } from './files'

const DAILY_WEATHER = [
  'year day maxt mint rain',
  ...Array.from({ length: 365 }, (_, index) => `2001 ${index + 1} 30 10 1`),
].join('\n')
const DAILY_WEATHER_PATH = join('weather', 'daily.met')

type OpenMetFileHandler = (event: Electron.IpcMainInvokeEvent) => Promise<unknown>

function getOpenFileHandler(): OpenMetFileHandler {
  registerFileHandlers()
  const registration = mocks.handle.mock.calls.find(
    ([channel]) => channel === IpcChannel.OpenMetFile,
  )
  if (!registration) throw new Error('Open .met file IPC handler was not registered')
  return registration[1] as OpenMetFileHandler
}

function createEvent(): Electron.IpcMainInvokeEvent {
  return { sender: {} } as Electron.IpcMainInvokeEvent
}

describe('open .met file IPC handler', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.fromWebContents.mockReturnValue(null)
    mocks.showOpenDialog.mockResolvedValue({ canceled: true, filePaths: [] })
  })

  it('returns cancelled when the dialog is cancelled', async () => {
    const result = await getOpenFileHandler()(createEvent())

    expect(result).toEqual({ status: 'cancelled' })
    expect(mocks.readFile).not.toHaveBeenCalled()
  })

  it('reads and parses the selected file', async () => {
    mocks.showOpenDialog.mockResolvedValue({
      canceled: false,
      filePaths: [DAILY_WEATHER_PATH],
    })
    mocks.readFile.mockResolvedValue(DAILY_WEATHER)

    const result = await getOpenFileHandler()(createEvent())

    expect(mocks.showOpenDialog).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Open weather file' }),
    )
    expect(mocks.readFile).toHaveBeenCalledWith(DAILY_WEATHER_PATH, 'utf8')
    expect(result).toMatchObject({
      status: 'ok',
      fileName: 'daily.met',
      climatology: { firstYear: 2001, lastYear: 2001, rainMm: expect.any(Array) },
    })
  })

  it('returns an error when the selected file cannot be read', async () => {
    mocks.showOpenDialog.mockResolvedValue({ canceled: false, filePaths: ['C:\\weather\\bad.met'] })
    mocks.readFile.mockRejectedValue(new Error('access denied'))

    await expect(getOpenFileHandler()(createEvent())).resolves.toEqual({
      status: 'error',
      message: 'Could not read the file: Error: access denied',
    })
  })

  it('uses the invoking window as the dialog parent when available', async () => {
    const parent = {}
    mocks.fromWebContents.mockReturnValue(parent)
    mocks.showOpenDialog.mockResolvedValue({ canceled: true, filePaths: [] })

    await getOpenFileHandler()(createEvent())

    expect(mocks.showOpenDialog).toHaveBeenCalledWith(
      parent,
      expect.objectContaining({ title: 'Open weather file' }),
    )
  })
})
