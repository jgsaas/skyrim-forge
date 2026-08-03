import { cpSync, mkdirSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = join(root, "package");
const dest = join(root, "dist-package");

if (!existsSync(src)) {
  console.error("Missing package/ source tree");
  process.exit(1);
}

rmSync(dest, { recursive: true, force: true });
mkdirSync(dest, { recursive: true });
cpSync(src, dest, { recursive: true });

writeFileSync(
  join(dest, "BUILD_INFO.json"),
  JSON.stringify(
    {
      syncedAt: new Date().toISOString(),
      source: "clients/mod/package",
      note: "Stub package for launcher install — no SKSE DLL",
    },
    null,
    2,
  ),
  "utf8",
);

console.log(`Synced ${src} -> ${dest}`);
