import Fastify, { type FastifyInstance } from "fastify";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import { pathToFileURL } from "node:url";
import { createDb } from "./db.js";
import { registerAuthRoutes } from "./routes/auth.js";
import { registerAccountRoutes } from "./routes/account.js";
import { registerAuthoringRoutes } from "./routes/authoring.js";
import { registerProfileRoutes } from "./routes/profile.js";

const db = createDb();
const port = Number(process.env.PORT ?? 3001);

/** Parses the configured CORS origins from the environment. */
function getCorsOrigins(): string[] | false {
  const origins = process.env.CORS_ORIGIN?.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
  return origins?.length ? origins : false;
}

export interface BuildAppOptions {
  /**
   * When set, registers all API routes under this path prefix. Used by the
   * desktop build so the SPA and API share one origin at "/api/...".
   */
  apiPrefix?: string;
}

/** Builds a configured Fastify app with all routes registered. */
export async function buildApp(options: BuildAppOptions = {}): Promise<FastifyInstance> {
  const { apiPrefix = "" } = options;
  const app = Fastify({
    bodyLimit: 2_000_000,
    logger: {
      redact: ["req.body", "req.headers.authorization", "req.headers.cookie"],
    },
  });
  app.removeContentTypeParser("application/json");
  app.addContentTypeParser(
    "application/json",
    { parseAs: "string" },
    (_req, body, done) => {
      if (!body) {
        done(null, {});
        return;
      }
      try {
        done(null, JSON.parse(body as string));
      } catch (err) {
        done(err as Error, undefined);
      }
    }
  );
  await app.register(helmet);
  await app.register(rateLimit, { global: false });

  const corsOrigins = getCorsOrigins();
  if (corsOrigins) {
    await app.register(cors, { origin: corsOrigins, credentials: true });
  }

  if (apiPrefix) {
    await app.register(
      async (scope) => {
        registerAuthRoutes(scope, db);
        registerAccountRoutes(scope, db);
        registerAuthoringRoutes(scope, db);
        registerProfileRoutes(scope, db);
      },
      { prefix: apiPrefix }
    );
  } else {
    registerAuthRoutes(app, db);
    registerAccountRoutes(app, db);
    registerAuthoringRoutes(app, db);
    registerProfileRoutes(app, db);
  }

  app.get("/health", async () => ({ ok: true }));

  return app;
}

/** Starts the Fastify API server. */
async function main() {
  const app = await buildApp();
  await app.listen({ port, host: "0.0.0.0" });
}

// Only start the HTTP server when run directly (the desktop bundle imports
// buildApp and listens on its own port).
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
