import { describe, expect, it } from "vitest";
import { detectSteamInstall } from "./steam-detect.js";

describe("detectSteamInstall", () => {
  it("uses override root when provided", () => {
    const result = detectSteamInstall({
      overrideRoot: "C:\\FakeSteam",
      pathExists: (p) =>
        p === "C:\\FakeSteam" ||
        p.includes("Skyrim Special Edition"),
    });
    expect(result.found).toBe(true);
    expect(result.method).toBe("override");
    expect(result.skyrimSePath).toContain("Skyrim Special Edition");
  });

  it("honors injected registryQuery stub", () => {
    const result = detectSteamInstall({
      platform: "win32",
      registryQuery: () => "D:\\Steam",
      pathExists: (p) => p === "D:\\Steam",
    });
    expect(result.method).toBe("registry");
    expect(result.steamRoot).toBe("D:\\Steam");
    expect(result.skyrimSePath).toBeNull();
  });

  it("falls back to common paths", () => {
    const result = detectSteamInstall({
      platform: "win32",
      registryQuery: () => null,
      pathExists: (p) => p === "C:\\Program Files (x86)\\Steam",
    });
    expect(result.method).toBe("common-path");
    expect(result.found).toBe(true);
  });

  it("returns none when nothing matches", () => {
    const result = detectSteamInstall({
      platform: "win32",
      pathExists: () => false,
    });
    expect(result.found).toBe(false);
    expect(result.method).toBe("none");
  });
});
