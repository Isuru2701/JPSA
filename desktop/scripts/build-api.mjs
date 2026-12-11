// Assembles the desktop API bundle:
//   - compiled Fastify API from the app workspace (apps/api/dist)
//   - prompt template files (apps/api/prompts)
//   - SQL migrations (apps/api/migrations)
//   - the desktop server entrypoint (src/desktop-server.mjs)
import { copyFile, mkdir, readdir, stat, rm, writeFile } from "node:fs/promises";
import { join, dirname, relative } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
const apiSrc = join(root, "..", "app", "apps", "api", "dist");
const promptsSrc = join(root, "..", "app", "apps", "api", "prompts");
const migrationsSrc = join(root, "..", "app", "apps", "api", "migrations");
const entrySrc = join(root, "src", "desktop-server.mjs");
const destRoot = join(root, "dist", "api");

async function copyDir(src, dest) {
  await mkdir(dest, { recursive: true });
  const entries = await readdir(src);
  for (const entry of entries) {
    const s = join(src, entry);
    const d = join(dest, entry);
    const info = await stat(s);
    if (info.isDirectory()) {
      await copyDir(s, d);
    } else {
      await copyFile(s, d);
    }
  }
}

await rm(destRoot, { recursive: true, force: true });
await copyDir(apiSrc, destRoot);
await copyDir(promptsSrc, join(destRoot, "prompts"));
await copyDir(migrationsSrc, join(destRoot, "migrations"));
await copyFile(entrySrc, join(destRoot, "desktop-server.mjs"));

// The compiled API is ESM, but the source workspace relies on its own
// package.json ("type": "module") for Node to treat the .js files as modules.
// Packaged builds run from resources/app.asar.unpacked/dist/api, where no
// package.json exists higher up the tree, so Node would fall back to CommonJS
// and fail with "Named export 'buildApp' not found". Ship a local package.json
// marker so the bundled API resolves as ESM regardless of install location.
await writeFile(join(destRoot, "package.json"), `${JSON.stringify({ type: "module" }, null, 2)}\n`, "utf-8");

console.log(`Assembled desktop API bundle in ${relative(root, destRoot)}`);