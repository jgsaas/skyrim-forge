import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export interface ModInstallResult {
  ok: boolean;
  source: string;
  destination: string;
  filesCopied: boolean;
  message: string;
}

export interface ModInstallOptions {
  /** Source package directory (defaults to clients/mod/dist-package). */
  sourceDir?: string;
  /** Install target (Skyrim Data or staging folder). */
  destinationDir: string;
  /** Injected fs ops for tests. */
  exists?: (p: string) => boolean;
  copyRecursive?: (src: string, dest: string) => void;
  ensureDir?: (p: string) => void;
  writeMarker?: (p: string, body: string) => void;
}

const __dirname = dirname(fileURLToPath(import.meta.url));

/** Resolve monorepo clients/mod/dist-package relative to this package. */
export function defaultModPackageDir(): string {
  return resolve(__dirname, "../../mod/dist-package");
}

/**
 * Copy the Forge mod stub package into a destination folder.
 *
 * Honesty: this only copies filesystem stubs from `dist-package`.
 * It does not inject into Skyrim.exe, register SKSE plugins with the game,
 * or modify Steam/Bethesda files beyond a user-chosen destination directory.
 */
export function installModPackage(
  options: ModInstallOptions,
): ModInstallResult {
  const source = resolve(options.sourceDir ?? defaultModPackageDir());
  const destination = resolve(options.destinationDir);
  const exists = options.exists ?? existsSync;
  const copyRecursive =
    options.copyRecursive ??
    ((src: string, dest: string) => {
      cpSync(src, dest, { recursive: true, force: true });
    });
  const ensureDir =
    options.ensureDir ??
    ((p: string) => {
      mkdirSync(p, { recursive: true });
    });
  const writeMarker =
    options.writeMarker ??
    ((p: string, body: string) => {
      writeFileSync(p, body, "utf8");
    });

  if (!exists(source)) {
    return {
      ok: false,
      source,
      destination,
      filesCopied: false,
      message: `Mod package not found at ${source}. Build @skyrim-forge/mod first (dist-package).`,
    };
  }

  ensureDir(destination);
  copyRecursive(source, destination);

  const marker = join(destination, ".skyrim-forge-installed");
  writeMarker(
    marker,
    JSON.stringify(
      {
        installedAt: new Date().toISOString(),
        source,
        note: "Stub install marker — not a real SKSE registration",
      },
      null,
      2,
    ),
  );

  return {
    ok: true,
    source,
    destination,
    filesCopied: true,
    message: `Copied Forge mod stub package to ${destination}`,
  };
}

export function readPackageManifest(sourceDir?: string): unknown {
  const dir = resolve(sourceDir ?? defaultModPackageDir());
  const manifestPath = join(dir, "manifest.json");
  if (!existsSync(manifestPath)) {
    return null;
  }
  return JSON.parse(readFileSync(manifestPath, "utf8")) as unknown;
}
