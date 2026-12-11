# Self-Authoring — Desktop App (Electron)

A self-contained desktop build of the Self-Authoring app. It bundles the React
frontend **and** the Fastify API, and persists data to a local **SQLite**
database — no PostgreSQL, Docker, or external services required.

Everything runs locally on your machine. Your accounts, Big Five (OCEAN)
results, and authoring documents are stored in a per-user SQLite file.

## How it works

- `electron/main.cjs` is the Electron main process.
- On launch it:
  1. Resolves the per-user data directory (`app.getPath("userData")`).
  2. Ensures the SQLite database file exists there.
  3. Spawns the bundled Fastify API (`dist/api/desktop-server.mjs`) as a child
     process on `http://127.0.0.1:38911`, using Electron's own Node runtime
     (`ELECTRON_RUN_AS_NODE=1`). The API applies its SQL migrations at startup
     and serves the API under `/api` plus the built React SPA at the root of the
     same origin.
  4. Waits for `/health`, then opens a `BrowserWindow` pointing at the server.
- When you close the window the app (and the child API process) shut down.

The bundled API is ESM. `scripts/build-api.mjs` writes a small
`dist/api/package.json` (`{"type":"module"}`) so Node resolves the compiled
`.js` files as modules after the app is installed, regardless of the install
path.

## Prerequisites

- Node.js 20+
- pnpm 9
- Windows 10/11 for building the Windows installer

## Build & run from source

Build the shared package, API, and web app first:

```bash
cd ../app && pnpm install            # one-time: shared, web, api deps
pnpm --filter shared build           # compile @self-authoring/shared
pnpm --filter api build              # compile the Fastify API
pnpm --filter web build              # compile the React SPA
```

Then assemble and launch the desktop app:

```bash
cd ../desktop
pnpm install                         # one-time: desktop deps (electron, etc.)
pnpm build                           # native rebuild + assemble API/SPA bundle
pnpm start                           # launch Electron
```

There is a convenience script that runs the whole source build:

```bash
cd desktop && pnpm build && pnpm start
```

## Build the Windows executables

```bash
cd desktop && pnpm dist              # electron-builder -> release/
```

This produces both distributions under `desktop/release/`:

| File | What it is |
|------|------------|
| `Self-Authoring Setup 0.1.0.exe` | NSIS installer (per-user; choose the install directory) |
| `Self-Authoring 0.1.0.exe` | Portable executable (unpacks to a temp folder on launch) |
| `win-unpacked/` | Unpacked build used by the installer; also runnable directly |

The application icon comes from `build-resources/icon.ico` and is embedded into
the app executable by electron-builder (`win.icon`). The installer and portable
wrapper use the same icon. `extraResources` also copies it next to the app so
the window/taskbar icon and installed shortcuts use it.

## Data & privacy

- Data lives in `<userData>/self-authoring.db`. On Windows this is
  `%APPDATA%\self-authoring-desktop\self-authoring.db`. Delete it to reset.
- A JWT secret is generated once into `<userData>/.jwt-secret` and reused so
  sessions stay valid across restarts.
- Startup and API errors are appended to `<userData>/main.log`.
- The optional AI "Present Overview" analysis still requires an
  `OPENAI_API_KEY`; without one that feature simply returns an error, exactly
  as in the hosted web app.

## Layout

```
desktop/
├── electron/main.cjs      # Electron main process (spawns API, opens window)
├── src/desktop-server.mjs # Fastify entry: /api routes + SPA static serving
├── scripts/
│   ├── build-api.mjs      # assemble dist/api (+ ESM package.json marker)
│   ├── build-web.mjs      # copy the web build into dist/web
│   └── smoke-test.mjs     # boot the bundled API and check /health
├── build-resources/       # app/installer icon
├── dist/api               # assembled Fastify API bundle (build output)
├── dist/web               # assembled React SPA (build output)
└── release/               # electron-builder output (installer + portable)
```

The API/backend code is reused from `../app/apps/api` unchanged; only the
desktop entrypoint (`src/desktop-server.mjs`) and the Electron wrapper are
desktop-specific.

## Troubleshooting

**`electron-builder` fails extracting `winCodeSign` with
`Cannot create symbolic link ... A required privilege is not held by the client`.**
electron-builder's Windows signing tools archive contains macOS symlinks. Either
enable Windows Developer Mode (or run the build once from an elevated shell),
or extract the cache without symlinks:

```powershell
$seven = "node_modules\.pnpm\7zip-bin@5.2.0\node_modules\7zip-bin\win\x64\7za.exe"
$cache = "$env:LOCALAPPDATA\electron-builder\Cache\winCodeSign"
& $seven x -snl- -bd -y "$cache\winCodeSign-2.6.0.7z" "-o$cache\winCodeSign-2.6.0"
```

**The installed app opens but the window never loads.** Check
`%APPDATA%\self-authoring-desktop\main.log` for the API child process output.
The bundled API must be able to resolve its `dist/api/package.json` marker so
its `.js` files load as ESM; run `pnpm build:api` if the marker is missing.
