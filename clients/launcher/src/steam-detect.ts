import { existsSync } from "node:fs";
import { join } from "node:path";

export interface SteamDetectResult {
  found: boolean;
  steamRoot: string | null;
  skyrimSePath: string | null;
  method: "registry" | "common-path" | "override" | "none";
  notes: string[];
}

export interface SteamDetectOptions {
  /** Injected for tests; real Windows registry lookup stays stubbed. */
  registryQuery?: () => string | null;
  /** Extra candidate roots (e.g. test fixtures). */
  extraRoots?: string[];
  /** Force a known install root (dev / CI). */
  overrideRoot?: string;
  /** Platform probe; defaults to process.platform. */
  platform?: NodeJS.Platform;
  /** existsSync override for tests. */
  pathExists?: (p: string) => boolean;
}

const COMMON_STEAM_ROOTS_WIN = [
  "C:\\Program Files (x86)\\Steam",
  "C:\\Program Files\\Steam",
  "D:\\Steam",
  "D:\\SteamLibrary",
];

const COMMON_STEAM_ROOTS_UNIX = [
  `${process.env.HOME ?? ""}/.steam/steam`,
  `${process.env.HOME ?? ""}/.local/share/Steam`,
];

const SKYRIM_SE_RELATIVE = join(
  "steamapps",
  "common",
  "Skyrim Special Edition",
);

/**
 * Detect Steam / Skyrim SE install paths.
 *
 * Honesty: this does **not** read the real Windows registry or launch Steam.
 * `registryQuery` is a mockable hook; default returns null. Detection walks
 * common filesystem paths only — suitable for scaffolding, not production.
 */
export function detectSteamInstall(
  options: SteamDetectOptions = {},
): SteamDetectResult {
  const notes: string[] = [];
  const pathExists = options.pathExists ?? existsSync;
  const platform = options.platform ?? process.platform;

  if (options.overrideRoot) {
    const skyrim = join(options.overrideRoot, SKYRIM_SE_RELATIVE);
    const hasSkyrim = pathExists(skyrim);
    notes.push("Using LAUNCHER_STEAM_ROOT / overrideRoot");
    return {
      found: pathExists(options.overrideRoot),
      steamRoot: options.overrideRoot,
      skyrimSePath: hasSkyrim ? skyrim : null,
      method: "override",
      notes,
    };
  }

  const registryPath = options.registryQuery?.() ?? null;
  if (registryPath && pathExists(registryPath)) {
    const skyrim = join(registryPath, SKYRIM_SE_RELATIVE);
    notes.push("Resolved via injected registryQuery stub");
    return {
      found: true,
      steamRoot: registryPath,
      skyrimSePath: pathExists(skyrim) ? skyrim : null,
      method: "registry",
      notes,
    };
  }
  if (platform === "win32") {
    notes.push(
      "Real HKCU/HKLM Steam registry read is stubbed; pass registryQuery to simulate",
    );
  }

  const roots = [
    ...(options.extraRoots ?? []),
    ...(platform === "win32" ? COMMON_STEAM_ROOTS_WIN : COMMON_STEAM_ROOTS_UNIX),
  ].filter(Boolean);

  for (const root of roots) {
    if (!pathExists(root)) continue;
    const skyrim = join(root, SKYRIM_SE_RELATIVE);
    notes.push(`Matched common path: ${root}`);
    return {
      found: true,
      steamRoot: root,
      skyrimSePath: pathExists(skyrim) ? skyrim : null,
      method: "common-path",
      notes,
    };
  }

  notes.push("No Steam root found on common paths");
  return {
    found: false,
    steamRoot: null,
    skyrimSePath: null,
    method: "none",
    notes,
  };
}
