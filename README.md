# MET Graph

Desktop app (Electron + React + TypeScript) that opens a `.met` daily weather file and plots
long-term monthly rainfall and temperature.

## Getting started

```bash
npm install
node node_modules/electron/install.js
npm run dev      # hot-reloading dev app
```

Then choose **Open .met file** and pick `sample-data/AU_Goondiwindi.met`.

| Script              | Purpose                                      |
| ------------------- | -------------------------------------------- |
| `npm run dev`       | Run with hot reload                          |
| `npm run build`     | Typecheck, then build to `out/`              |
| `npm start`         | Run the production build (run `build` first) |
| `npm test`          | Unit tests (Vitest)                          |
| `npm run typecheck` | TypeScript checks for both main and renderer |
| `npm run lint`      | ESLint                                       |
| `npm run format`    | Prettier                                     |

## Project layout

```
src/
  shared/      Types and IPC contract used by every process (no runtime dependencies)
  main/        Main process: app lifecycle, windows, IPC handlers
    ipc/         One module per feature area, registered in ipc/index.ts
    services/    Pure logic with no Electron imports (easy to unit test)
  preload/     The only bridge between main and renderer; exposes window.api
  renderer/    React app (sandboxed web page, no Node access)
    src/components, hooks, lib, assets
sample-data/   Example input files
```

## Adding a feature that needs the OS (the recipe)

1. Add the channel name and any request/response types in `src/shared/ipc.ts`.
2. Add the method to the `MetApi` interface there.
3. Implement the handler in `src/main/ipc/<area>.ts` and register it in `src/main/ipc/index.ts`.
   Keep real logic in `src/main/services/` and test it.
4. Expose it in `src/preload/index.ts` (the compiler enforces it matches `MetApi`).
5. Call `window.api.<method>()` from a hook in `src/renderer/src/hooks/`.

## Conventions

- **Security:** `contextIsolation` and `sandbox` on, `nodeIntegration` off, strict CSP in
  `src/renderer/index.html`. Expose narrow, specific methods. Never expose `ipcRenderer` itself.
- **Errors:** expected failures (bad file, cancelled dialog) are returned as data in the IPC result
  type, not thrown across the process boundary.
- **Imports:** `@shared/*` and `@renderer/*` path aliases (see `electron.vite.config.ts`).

## Not set up yet

- **Packaging and installers:** add `electron-builder` (or Electron Forge's makers) plus code signing.
- **CI:** run `npm run typecheck`, `npm run lint` and `npm test` on every push.
- **Renderer tests:** add Vitest with Testing Library when components grow logic.
- **Routing and state:** add them when there is more than one screen.
