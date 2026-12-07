import { registerFileHandlers } from './files'

/** Register every IPC handler. Add new feature modules here. */
export function registerIpcHandlers(): void {
  registerFileHandlers()
}
