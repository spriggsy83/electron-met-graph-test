import type { MonthlyClimatology } from './types'

/** Every IPC channel name lives here so main, preload and renderer can't drift apart. */
export const IpcChannel = {
  OpenMetFile: 'files:open-met',
  OpenMetFileRequested: 'files:open-met-requested',
} as const

/** Expected failures travel as data, not as thrown errors, so the UI can handle them. */
export type OpenMetFileResult =
  | { status: 'ok'; fileName: string; climatology: MonthlyClimatology }
  | { status: 'cancelled' }
  | { status: 'error'; message: string }

/** The API the preload script exposes to the renderer as `window.api`. */
export interface MetApi {
  openMetFile: () => Promise<OpenMetFileResult>
  onOpenMetFileRequested: (callback: () => void) => () => void
}
