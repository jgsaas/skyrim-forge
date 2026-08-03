import { describe, expect, it } from "vitest";
import { xpForLevel, levelForXp, MAX_XP, MAX_LEVEL } from "./xp-curve.js";

/**
 * Documented OSRS cumulative XP thresholds used as the contract table.
 * Source: classic OSRS formula (see README / xp-curve.ts).
 */
const OSRS_TABLE: Array<[level: number, xp: number]> = [
  [1, 0],
  [2, 83],
  [3, 174],
  [4, 276],
  [5, 388],
  [10, 1154],
  [15, 2411],
  [20, 4470],
  [25, 7839],
  [30, 13363],
  [40, 37224],
  [50, 101333],
  [60, 273742],
  [70, 737627],
  [80, 1986068],
  [90, 5346332],
  [92, 6517253],
  [99, 13_034_431],
];

describe("xpForLevel", () => {
  it("matches the documented OSRS table for levels 1–99", () => {
    for (const [level, xp] of OSRS_TABLE) {
      expect(xpForLevel(level), `level ${level}`).toBe(xp);
    }
  });

  it("rejects out-of-range levels", () => {
    expect(() => xpForLevel(0)).toThrow(RangeError);
    expect(() => xpForLevel(100)).toThrow(RangeError);
  });
});

describe("levelForXp", () => {
  it("inverts xpForLevel for table entries", () => {
    for (const [level, xp] of OSRS_TABLE) {
      expect(levelForXp(xp), `xp ${xp}`).toBe(level);
    }
  });

  it("returns the floor level between thresholds", () => {
    expect(levelForXp(82)).toBe(1);
    expect(levelForXp(83)).toBe(2);
    expect(levelForXp(84)).toBe(2);
    expect(levelForXp(101332)).toBe(49);
    expect(levelForXp(101333)).toBe(50);
  });

  it("clamps at max level / max xp", () => {
    expect(levelForXp(MAX_XP)).toBe(MAX_LEVEL);
    expect(levelForXp(MAX_XP + 1_000_000)).toBe(MAX_LEVEL);
  });
});
