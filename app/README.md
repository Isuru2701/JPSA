# Self-Authoring Web App Source

The React SPA and Fastify API behind the Self-Authoring desktop app. This workspace is shared by the Electron shell in [`../desktop`](../desktop), and can still be run in a browser for development or optional Docker self-hosting.

Persistence is a local **SQLite** database via `better-sqlite3`, configured with `DATABASE_URL`. PostgreSQL, Prisma, and a separate database container are no longer used.

## Desktop app

The desktop app is the primary distribution. See [../desktop/README.md](../desktop/README.md) to run it from source or build the Windows installer and portable executable.

## Local web development

```bash
cd app
pnpm install
cp apps/api/.env.example apps/api/.env
pnpm dev
```

- Web UI: [http://localhost:5173](http://localhost:5173)
- API: [http://localhost:3001](http://localhost:3001)
- The Vite dev server proxies `/api/*` to the API and strips the `/api` prefix.
- Set `JWT_SECRET` in `apps/api/.env` before starting.
- SQLite migrations are plain SQL kept in `apps/api/src/db.ts` and applied automatically at API startup.

## Docker (optional self-hosting)

```bash
cd app
cp apps/api/.env.example apps/api/.env   # set JWT_SECRET; add OPENAI_API_KEY for AI analysis
docker compose up --build
```

Open [http://localhost:8080](http://localhost:8080). This builds the API and web images and starts two services; SQLite data is stored in the `api_data` Docker volume. There is no PostgreSQL service.

If the frontend and API are served from different origins, set `CORS_ORIGIN` to the allowed origin (or a comma-separated allowlist).

## Data source

Program content (300 OCEAN items, prompts, trait text) comes from committed files in `packages/shared/` — especially `ocean-items.json`. Notion was scraped once into `self-authoring+scraper/` before this app existed; the app never re-scrapes Notion.

Question data lives in `packages/shared/ocean-items.json`. Do not re-run the Notion scraper or `build:items` unless you intentionally replace that dataset.

## Project structure

```
app/
├── apps/
│   ├── api/          # Fastify API + SQLite data layer (better-sqlite3)
│   └── web/          # React PWA frontend (Vite)
├── packages/
│   └── shared/       # Shared types + ocean-items.json
├── docker/           # nginx config + API entrypoint for Docker
├── Dockerfile.api
├── Dockerfile.web
└── docker-compose.yml
```

## Environment variables

| Variable | Default | Purpose |
|----------|---------|---------|
| `DATABASE_URL` | `file:./self-authoring.db` | SQLite database file |
| `JWT_SECRET` | — | Signs session cookies; required |
| `CORS_ORIGIN` | — | Allowed origin(s) when the web UI is served separately |
| `PORT` | `3001` | API port |
| `APP_URL` | `http://localhost:8080` | Public web app URL used in links (e.g. password reset) |
| `OPENAI_API_KEY` | — | Enables the optional Present Overview AI analysis |
| `OPENAI_MODEL` | `gpt-4o-mini` | OpenAI model for AI analysis |
| `OPENAI_REASONING_EFFORT` | — | Optional reasoning effort for GPT-5/reasoning models |

## API Endpoints

Routes are served under `/api` when proxied by the Docker web container or the desktop app.

| Method | Path | Description |
|--------|------|-------------|
| POST | `/auth/register` | Create account and set the auth cookie |
| POST | `/auth/login` | Sign in and set the auth cookie |
| POST | `/auth/logout` | Clear the auth cookie |
| POST | `/auth/forgot-password` | Request a password-reset token |
| POST | `/auth/reset-password` | Reset a password with a token |
| GET | `/auth/me` | Current user |
| PUT | `/account/password` | Change password |
| PUT | `/account/email` | Change email |
| DELETE | `/account` | Delete the account and its data |
| GET | `/profile` | Latest OCEAN profile / Present Overview |
| GET | `/authoring` | List the user's authoring documents |
| GET | `/authoring/:module` | Get a module document |
| PUT | `/authoring/:module` | Upsert a module document |
| POST | `/authoring/present/overview` | Generate the Present Overview analysis |
| GET | `/health` | Health check |

## Migrating from the older Docker + PostgreSQL setup

Older checkouts used PostgreSQL, Prisma, and a Postgres service in `docker-compose.yml`. That stack has been replaced by SQLite and inline SQL migrations:

- The API opening the database now runs migrations from `apps/api/src/db.ts`.
- `DATABASE_URL` points at a SQLite file instead of a Postgres connection string.
- Docker Compose starts only the API and web containers and persists SQLite in a volume.
- The desktop app reuses the same API code with a per-user database file.
