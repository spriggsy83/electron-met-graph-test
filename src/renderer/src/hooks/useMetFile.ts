import { useCallback, useEffect, useState } from 'react'
import type { MonthlyClimatology } from '@shared/types'

export type MetFileState =
  | { status: 'empty' }
  | { status: 'loaded'; fileName: string; climatology: MonthlyClimatology }
  | { status: 'error'; message: string }

/** Asks the main process to show the Open dialog and load the chosen file. */
export function useMetFile() {
  const [state, setState] = useState<MetFileState>({ status: 'empty' })
  const [busy, setBusy] = useState(false)

  const open = useCallback(async () => {
    setBusy(true)
    try {
      const result = await window.api.openMetFile()
      if (result.status === 'ok') {
        setState({ status: 'loaded', fileName: result.fileName, climatology: result.climatology })
      } else if (result.status === 'error') {
        setState({ status: 'error', message: result.message })
      } // 'cancelled': keep whatever was showing
    } catch (err) {
      setState({ status: 'error', message: `Something went wrong: ${String(err)}` })
    } finally {
      setBusy(false)
    }
  }, [])

  useEffect(() => window.api.onOpenMetFileRequested(open), [open])

  return { state, busy, open }
}
