# MET Graph

Demo desktop app (Electron + React + TypeScript) that opens a `.met` daily weather file and plots
long-term monthly rainfall and temperature.

## Getting started

Installation requires [Node.js and NPM](https://nodejs.org/en/download). Then...  

```bash
npm install
node node_modules/electron/install.js
npm run dev      # hot-reloading dev app
```

Then choose **Open .met file** and pick `sample-data/AU_Goondiwindi.met`.

| Script              | Purpose                                                     |
| ------------------- | ----------------------------------------------------------- |
| `npm run dev`       | Run with hot reload                                         |
| `npm run build`     | Typecheck, then build to `out/`                             |
| `npm run package`   | Build an unpacked app folder in `dist/` (fast, for testing) |
| `npm run make`      | Build the Windows installer in `dist/`                      |
| `npm start`         | Run the production build (run `build` first)                |
| `npm test`          | Unit tests (Vitest)                                         |
| `npm run typecheck` | TypeScript checks for both main and renderer                |
| `npm run lint`      | ESLint                                                      |
| `npm run format`    | Prettier                                                    |
| `npm run check`     | All tests and checks                                        |

## Project layout

```
src/
  shared/      Types and IPC contract used across processes (no runtime dependencies)
  main/        App lifecycle, native menus and dialogs, IPC handlers
    ipc/         OS-facing handlers, registered in ipc/index.ts
    services/    Business logic without Electron dependencies
  preload/     Narrow, typed bridge from Electron to the renderer
  renderer/    Sandboxed React UI; calls OS-facing features through window.api
    src/components, hooks, lib, assets
sample-data/   Example input files
```

## How opening a file works

The toolbar button and **File → Open .met file…** both call the same `open` function in
`useMetFile`. The application menu sends a one-way IPC notification to the renderer; the preload
bridge exposes that notification as a callback subscription without exposing Electron's
`ipcRenderer`. The hook then invokes the file-opening API, and the main process shows the native
dialog, reads the selected file, and calls the parser. The result returns through IPC and updates
the renderer's loading, error, or chart state.

This keeps UI state in React while OS access and file parsing remain in the main process.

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

Rainfall is summed by month for each year and then averaged across the years in the file.
Temperatures are averaged across the valid daily observations in each month.

## Not set up yet

- **Production polish:** an app icon, code signing, and auto-update. See `forge.config.js`.
- **CI:** run `npm run typecheck`, `npm run lint` and `npm test` on every push.
- **Renderer tests:** add Vitest with Testing Library when components grow logic.
- **Routing and state:** add them when there is more than one screen.
