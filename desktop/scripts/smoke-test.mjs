// Smoke test that replicates the Electron main boot sequence (minus the GUI)
// to validate bundle layout, migrations, server spawn, and health readiness.
import { spawn } from "node:child_process";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import fs from "node:fs";
import crypto from "node:crypto";

const here = dirname(fileURLToPath(import.meta.url));
const base = join(here, ".."); // desktop/
const PORT = 38912;
const HOST = "127.0.0.1";

const dataDir = join(process.env.TEMP, "sa-smoke-data");
fs.mkdirSync(dataDir, { recursive: true });
const dbPath = join(dataDir, "self-authoring.db");
if (fs.existsSync(dbPath)) fs.unlinkSync(dbPath);

const secretPath = join(dataDir, ".jwt-secret");
let secret = fs.existsSync(secretPath) ? fs.readFileSync(secretPath, "utf-8").trim() : null;
if (!secret) {
  secret = crypto.randomBytes(32).toString("hex");
  fs.writeFileSync(secretPath, secret, "utf-8");
}

function runMigrations() {
  const cli = join(base, "node_modules", "prisma", "build", "index.js");
  const schema = join(base, "prisma", "schema.prisma");
  const dbUrl = `file:${dbPath}`;
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [cli, "migrate", "deploy", "--schema", schema], {
      env: { ...process.env, DATABASE_URL: dbUrl },
      stdio: ["ignore", "pipe", "pipe"],
    });
    let out = "";
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (out += d));
    child.on("close", (code) => (code === 0 ? resolve() : reject(new Error(`migrate fail ${code}: ${out}`))));
  });
}

function startServer() {
  const entry = join(base, "dist", "api", "desktop-server.js");
  const env = {
    ...process.env,
    DATABASE_URL: `file:${dbPath}`,
    JWT_SECRET: secret,
    PORT: String(PORT),
    NODE_ENV: "",
  };
  const child = spawn(process.execPath, [entry], { env, stdio: ["ignore", "pipe", "pipe"] });
  child.stdout.on("data", (d) => process.stdout.write("[server] " + d));
  child.stderr.on("data", (d) => process.stderr.write("[server-err] " + d));
  child.on("exit", (c) => console.log("server exit", c));
  return child;
}

async function waitForServer() {
  const start = Date.now();
  while (Date.now() - start < 30000) {
    try {
      const res = await fetch(`http://${HOST}:${PORT}/health`);
      if (res.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error("server not ready");
}

console.log("migrating...");
await runMigrations();
console.log("migrations ok");
const child = startServer();
try {
  await waitForServer();
  console.log("server healthy");
  const s = await fetch(`http://${HOST}:${PORT}/`);
  const html = await s.text();
  const title = html.match(/<title>(.*?)<\/title>/)?.[1];
  console.log("SPA title:", title);
} finally {
  child.kill();
}
console.log("SMOKE TEST PASSED");
process.exit(0);
