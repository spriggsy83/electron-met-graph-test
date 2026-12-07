# MET Graph

Demo desktop app (Electron + React + TypeScript) that opens a `.met` daily weather file and plots
long-term monthly rainfall and temperature.

## Getting started

```bash
npm install
node node_modules/electron/install.js
npm run dev      # hot-reloading dev app
```

Then choose **Open .met file** and pick `sample-data/AU_Goondiwindi.met`.

| Script                 | Purpose                                                     |
| -----------------------| ----------------------------------------------------------- |
| `npm run dev`          | Run with hot reload                                         |
| `npm run build`        | Typecheck, then build to `out/`                             |
| `npm run package`      | Build an unpacked app folder in `dist/` (fast, for testing) |
| `npm run dist:win`     | Build the Windows installer in `dist/`                      |
| `npm start`            | Run the production build (run `build` first)                |
| `npm test`             | Unit tests (Vitest)                                         |
| `npm run typecheck`    | TypeScript checks for both main and renderer                |
| `npm run lint`         | ESLint                                                      |
| `npm run format`       | Prettier                                                    |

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

## Packaging (Electron Forge)

`forge.config.js` packages only the electron-vite build output (`out/`). Forge's own output goes to
`dist/` because `out/` is already taken. All runtime code is bundled by Vite, so every package is a
devDependency and `node_modules` is not shipped. Things that are easy to trip over:

- Add `npm run build` before any Forge command (the `package` and `make` scripts already do).
- `electron-squirrel-startup` handles Windows installer events; it is bundled into the main process.
- Security fuses are switched on at package time (see `forge.config.js`).
- Installers only build for the OS you run on (Windows: Squirrel `.exe`; Linux: `.deb`/`.rpm`).

## Supported .met variations

Only the columns `year`, `day`, `maxt`, `mint` and `rain` are required, in any order and
capitalisation. The header is the first non-`!` line naming both `year` and `day`, so a leading
`site`, `xDate` or `#Date` column (or none) all work, as do tab- or space-separated files. Non-numeric
rows (the units line, blanks) are skipped. Extra columns are ignored. See the variants in
`src/main/services/metParser.test.ts`.

## Not set up yet

- **Production polish:** an app icon, code signing, and auto-update. See `forge.config.js`.
- **CI:** run `npm run typecheck`, `npm run lint` and `npm test` on every push.
- **Renderer tests:** add Vitest with Testing Library when components grow logic.
- **Routing and state:** add them when there is more than one screen.
