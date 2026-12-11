// Desktop API server entrypoint.
// Builds the same Fastify app as the web API, then additionally serves the
// bundled React SPA on the same origin so cookie auth and relative /api calls
// work natively inside Electron.
import FastifyStatic from "@fastify/static";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { existsSync } from "node:fs";
import { buildApp } from "./index.js";

const here = dirname(fileURLToPath(import.meta.url));

/**
 * When packaged, this file lives in app.asar.unpacked/dist/api while the SPA
 * lives in app.asar/dist/web. Try both locations.
 */
function findWebRoot() {
  const candidates = [
    join(here, "..", "web"),
    join(here, "..", "..", "dist", "web"),
  ];
  for (const candidate of candidates) {
    if (existsSync(join(candidate, "index.html"))) return candidate;
  }
  return candidates[0];
}

const webRoot = findWebRoot();
const port = Number(process.env.PORT ?? 38911);

function serveSpa(app) {
  app.register(FastifyStatic, {
    root: webRoot,
    wildcard: false,
    maxAge: process.env.NODE_ENV === "production" ? "1h" : 0,
  });

  app.setNotFoundHandler((request, reply) => {
    const method = (request.method || "GET").toUpperCase();
    const url = request.raw.url || "";
    const isApi = url.startsWith("/api/") || url === "/api";
    const isHealth = url.startsWith("/health");
    if (!isApi && !isHealth && (method === "GET" || method === "HEAD")) {
      return reply.sendFile("index.html");
    }
    return reply.code(404).send({ error: "Not found" });
  });
}

// The React SPA calls the API under a "/api" prefix (same convention as the
// Docker web container, which strips "/api" before proxying). Register the API
// routes directly under "/api" so the frontend works unchanged on one origin.
async function main() {
  const app = await buildApp({ apiPrefix: "/api" });
  serveSpa(app);
  await app.listen({ port, host: "127.0.0.1" });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});