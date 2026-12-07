/// <reference types="vite/client" />
import type { MetApi } from '@shared/ipc'

declare global {
  interface Window {
    /** Exposed by src/preload/index.ts */
    api: MetApi
  }
}
