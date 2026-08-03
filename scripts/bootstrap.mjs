#!/usr/bin/env node
/**
 * Copies .env.example → .env if missing.
 */
import { copyFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const envPath = join(root, ".env");
const example = join(root, ".env.example");

if (!existsSync(envPath) && existsSync(example)) {
  copyFileSync(example, envPath);
  console.log("Created .env from .env.example");
} else {
  console.log(".env already present or example missing");
}
