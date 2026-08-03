import { describe, expect, it } from "vitest";
import { installModPackage } from "./mod-install.js";
import { formatPlaytimeDisplay } from "./accounts-client.js";

describe("installModPackage", () => {
  it("fails when source package is missing", () => {
    const result = installModPackage({
      sourceDir: "/missing-package",
      destinationDir: "/tmp/forge-out",
      exists: () => false,
    });
    expect(result.ok).toBe(false);
    expect(result.filesCopied).toBe(false);
  });

  it("copies package and writes install marker", () => {
    const copied: Array<[string, string]> = [];
    const markers: string[] = [];
    const result = installModPackage({
      sourceDir: "/pkg",
      destinationDir: "/out",
      exists: (p) => p === "/pkg" || p.endsWith("pkg"),
      ensureDir: () => undefined,
      copyRecursive: (src, dest) => {
        copied.push([src, dest]);
      },
      writeMarker: (p) => {
        markers.push(p);
      },
    });
    expect(result.ok).toBe(true);
    expect(copied).toHaveLength(1);
    expect(markers.some((m) => m.includes(".skyrim-forge-installed"))).toBe(
      true,
    );
  });
});

describe("formatPlaytimeDisplay", () => {
  it("formats ticks into minutes and hours", () => {
    const d = formatPlaytimeDisplay({ creditCents: 50, remainingTicks: 10 });
    expect(d.remainingMinutes).toBe(60);
    expect(d.estimatedHours).toBe(1);
    expect(d.label).toContain("60 min");
  });
});
