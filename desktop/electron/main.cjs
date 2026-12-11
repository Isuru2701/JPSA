const { app, BrowserWindow, shell, session } = require("electron");
const { spawn } = require("node:child_process");
const { join } = require("node:path");
const fs = require("node:fs");
const crypto = require("node:crypto");

const SERVER_PORT = 38911;
const HOST = "127.0.0.1";

let serverProcess = null;
let mainWindow = null;

/** Returns the per-user data directory (created if missing). */
function dataDir() {
  return app.getPath("userData");
}

/** Returns a stable local path to the SQLite database file. */
function dbPath() {
  return join(dataDir(), "self-authoring.db");
}

/**
 * Persists a generated JWT secret in the user data directory so sessions stay
 * valid across app restarts.
 */
function jwtSecret() {
  const secretPath = join(dataDir(), ".jwt-secret");
  if (fs.existsSync(secretPath)) {
    return fs.readFileSync(secretPath, "utf-8").trim();
  }
  const secret = crypto.randomBytes(32).toString("hex");
  fs.writeFileSync(secretPath, secret, "utf-8");
  return secret;
}

/** Root of the bundled app files (unpacked when packaged, project dir when running from source). */
function appBase() {
  return app.isPackaged
    ? join(process.resourcesPath, "app.asar.unpacked")
    : join(__dirname, "..");
}

/**
 * Applies pending SQL migrations against the local database file.
 * Migrations run inside the API server at startup; here we only ensure the
 * database file and its directory exist so the double-click launch has a
 * writable location.
 */
function ensureDatabase() {
  fs.mkdirSync(dataDir(), { recursive: true });
  const dbFile = dbPath();
  if (!fs.existsSync(dbFile)) fs.writeFileSync(dbFile, "");
}

/** Appends a line to the log file in the user data directory (best effort). */
function log(...parts) {
  const message = parts
    .map((p) => (p instanceof Error ? (p.stack ?? p.message) : typeof p === "string" ? p : JSON.stringify(p)))
    .join(" ");
  console.error(message);
  try {
    fs.appendFileSync(join(app.getPath("userData"), "main.log"), `${new Date().toISOString()} ${message}\n`);
  } catch {
    // ignore
  }
}

/** Starts the bundled Fastify API as a child process. */
function startServer() {
  const entry = join(appBase(), "dist", "api", "desktop-server.mjs");
  log("Starting API server from", entry);
  const env = {
    ...process.env,
    ELECTRON_RUN_AS_NODE: "1",
    DATABASE_URL: `file:${dbPath()}`,
    JWT_SECRET: jwtSecret(),
    PORT: String(SERVER_PORT),
    // Intentionally not "production" so the session cookie is not flagged
    // Secure (the desktop serves over plain http://127.0.0.1).
    NODE_ENV: "",
  };
  serverProcess = spawn(process.execPath, [entry], {
    env,
    stdio: ["ignore", "pipe", "pipe"],
  });
  serverProcess.stdout.on("data", (d) => process.stdout.write(d));
  serverProcess.stderr.on("data", (d) => {
    process.stderr.write(d);
    try {
      fs.appendFileSync(join(app.getPath("userData"), "main.log"), d.toString());
    } catch {
      // ignore
    }
  });
  serverProcess.on("error", (err) => log("API server failed to spawn:", err));
  serverProcess.on("exit", (code) => {
    log(`API server exited with code ${code}`);
    if (code && code !== 0 && serverProcess) {
      log("API server exited unexpectedly; quitting app");
      app.quit();
    }
  });
}

/** Polls the server /health endpoint until it is ready. */
async function waitForServer(timeoutMs = 30000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`http://${HOST}:${SERVER_PORT}/health`);
      if (res.ok) return true;
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error("API server did not become ready in time");
}

/**
 * The React build registers a PWA service worker that precaches the UI.
 * In a packaged desktop app that cache can keep serving an older bundle after
 * an update, so drop it on launch. Cookies and localStorage are untouched.
 */
async function clearStaleWebCaches() {
  try {
    await session.defaultSession.clearStorageData({
      storages: ["serviceworkers", "cachestorage"],
    });
  } catch (err) {
    log("Failed to clear web caches:", err);
  }
}

function createWindow() {
  // Packaged builds load the icon from the bundled build resources; from
  // source it lives in the project directory.
  const icon = app.isPackaged
    ? join(process.resourcesPath, "icon.ico")
    : join(__dirname, "..", "build-resources", "icon.ico");
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 900,
    minWidth: 900,
    minHeight: 640,
    title: "Self-Authoring",
    icon,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    },
  });
  mainWindow.setMenuBarVisibility(false);
  mainWindow.loadURL(`http://${HOST}:${SERVER_PORT}`);
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: "deny" };
  });
  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

app.whenReady().then(async () => {
  try {
    fs.mkdirSync(dataDir(), { recursive: true });
    ensureDatabase();
    await clearStaleWebCaches();
    startServer();
    await waitForServer();
    createWindow();
  } catch (err) {
    log("Failed to start Self-Authoring:", err);
    app.quit();
  }

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  app.quit();
});

app.on("before-quit", () => {
  if (serverProcess) {
    serverProcess.kill();
  }
});