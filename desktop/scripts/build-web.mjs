// Copies the built React SPA from the app workspace into the desktop bundle.
import { copyFile, mkdir, readdir, stat, rm } from "node:fs/promises";
import { join, dirname, relative } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
const srcRoot = join(root, "..", "app", "apps", "web", "dist");
const destRoot = join(root, "dist", "web");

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
await copyDir(srcRoot, destRoot);
console.log(`Copied web build to ${relative(root, destRoot)}`);