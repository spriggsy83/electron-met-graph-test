import { ClimateChart } from './components/ClimateChart'
import { useMetFile } from './hooks/useMetFile'

export default function App() {
  const { state, busy, open } = useMetFile()

  return (
    <div className="app">
      <header className="toolbar">
        <button type="button" onClick={open} disabled={busy}>
          Open .met file
        </button>
        {state.status === 'loaded' && <span className="file-name">{state.fileName}</span>}
      </header>

      <main>
        {state.status === 'empty' && (
          <p className="message">
            Open a .met weather file to see its monthly rainfall and temperature.
          </p>
        )}
        {state.status === 'error' && (
          <p className="message message-error" role="alert">
            {state.message}
          </p>
        )}
        {state.status === 'loaded' && (
          <div className="chart-wrap">
            <ClimateChart climatology={state.climatology} />
          </div>
        )}
      </main>
    </div>
  )
}
