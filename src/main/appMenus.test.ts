import { beforeEach, describe, expect, it, vi } from 'vitest'
import { IpcChannel } from '@shared/ipc'

const mocks = vi.hoisted(() => ({
  setApplicationMenu: vi.fn(),
  getFocusedWindow: vi.fn(),
  getAllWindows: vi.fn(),
  quit: vi.fn(),
}))

vi.mock('electron', () => ({
  Menu: {
    buildFromTemplate: (template: unknown) => {
      mocks.setApplicationMenu(template)
      return template
    },
    setApplicationMenu: vi.fn(),
  },
  app: { quit: mocks.quit },
  BrowserWindow: {
    getFocusedWindow: mocks.getFocusedWindow,
    getAllWindows: mocks.getAllWindows,
  },
}))

import { installApplicationMenu } from './appMenus'

interface MenuItem {
  label?: string
  submenu?: MenuItem[]
  click?: () => void
}

function getOpenMenuItem(): MenuItem {
  installApplicationMenu()
  const template = mocks.setApplicationMenu.mock.calls[0][0] as MenuItem[]
  const fileMenu = template.find((item) => item.label === 'File')
  const openMenuItem = fileMenu?.submenu?.find((item) => item.label === 'Open .met file...')
  if (!openMenuItem?.click) throw new Error('Open .met file menu item was not installed')
  return openMenuItem
}

describe('application menu', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.getFocusedWindow.mockReturnValue(null)
    mocks.getAllWindows.mockReturnValue([])
  })

  it('sends an open request to the focused window', () => {
    const send = vi.fn()
    mocks.getFocusedWindow.mockReturnValue({ webContents: { send } })

    getOpenMenuItem().click?.()

    expect(send).toHaveBeenCalledWith(IpcChannel.OpenMetFileRequested)
    expect(mocks.getAllWindows).not.toHaveBeenCalled()
  })

  it('falls back to the first open window when none is focused', () => {
    const send = vi.fn()
    mocks.getAllWindows.mockReturnValue([{ webContents: { send } }])

    getOpenMenuItem().click?.()

    expect(send).toHaveBeenCalledWith(IpcChannel.OpenMetFileRequested)
  })

  it('does nothing when no windows are open', () => {
    expect(() => getOpenMenuItem().click?.()).not.toThrow()
    expect(mocks.getAllWindows).toHaveBeenCalled()
  })
})
