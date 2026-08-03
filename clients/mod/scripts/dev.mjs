import { spawn } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

await import("./sync-dist-package.mjs");

const child = spawn(
  "npx",
  ["tsc", "-p", "tsconfig.json", "--watch", "--preserveWatchOutput"],
  { cwd: root, stdio: "inherit", shell: true },
);

child.on("exit", (code) => process.exit(code ?? 0));
