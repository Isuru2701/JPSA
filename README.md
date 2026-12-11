# Self-Authoring

A standalone desktop app for the [Self-Authoring](https://www.selfauthoring.com/) programs and a 300-item Big Five (OCEAN) personality assessment.

Everything runs locally on your machine. An [Electron](https://www.electronjs.org/) shell hosts a bundled Fastify API and stores your data in a local **SQLite** database — no PostgreSQL, Docker, or external services are required. The optional Present Overview AI analysis can use an OpenAI API key.

## Quick start (prebuilt)

Windows builds are produced in [`desktop/release/`](desktop/release/):

| File | What it is |
|------|------------|
| `Self-Authoring Setup 0.1.0.exe` | Installer (per-user install with shortcuts) |
| `Self-Authoring 0.1.0.exe` | Portable executable (unpacks to a temp folder on launch) |

Both builds keep your data in `%APPDATA%\self-authoring-desktop\self-authoring.db`. To reset the app, close it and delete that file (and `%APPDATA%\self-authoring-desktop\.jwt-secret`).

## Build from source

Requirements: Node.js 20+, pnpm 9, and Windows 10/11 for the Windows installer.

```bash
# 1. Build the shared package, API, and React SPA
cd app
pnpm install
pnpm --filter shared build
pnpm --filter api build
pnpm --filter web build

# 2. Assemble and package the desktop app
cd ../desktop
pnpm install
pnpm build        # rebuild native modules + bundle the API and SPA
pnpm dist         # installer and portable exe in release/

# Optional: run the desktop app without packaging
pnpm start
```

See [desktop/README.md](desktop/README.md) for desktop build details, and [app/README.md](app/README.md) for browser development and optional Docker self-hosting.

## Repository layout

| Path | Description |
|------|-------------|
| `desktop/` | Electron shell, bundled SQLite API/SPA, Windows installer and portable builds |
| `app/` | React SPA + Fastify API source used by the desktop app (and optional Docker self-hosting) |
| `self-authoring+scraper/` | One-time Notion scrape of program content (reference only) |

## Stack

React · Vite · Fastify · SQLite (`better-sqlite3`) · Electron · OpenAI (optional OCEAN analysis)
