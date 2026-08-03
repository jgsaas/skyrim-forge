/**
 * OSRS-inspired exponential XP curve (levels 1–99).
 *
 * Cumulative XP required to *reach* level `L` (level 1 = 0):
 *
 *   xpForLevel(L) = floor( Σ_{i=1}^{L-1} floor(i + 300 × 2^(i/7)) / 4 )
 *
 * This matches the classic Old School RuneScape formula.
 * Max level 99 requires 13,034,431 XP.
 */

export const MAX_LEVEL = 99;
export const MAX_XP = 13_034_431;

/** Precomputed cumulative XP thresholds for levels 1..99 (index = level). */
const XP_TABLE: number[] = (() => {
  const table: number[] = [0, 0]; // unused index 0; level 1 = 0
  let points = 0;
  for (let lvl = 1; lvl < MAX_LEVEL; lvl++) {
    points += Math.floor(lvl + 300 * Math.pow(2, lvl / 7));
    table[lvl + 1] = Math.floor(points / 4);
  }
  return table;
})();

/** Cumulative XP required to reach `level` (1 → 0, 99 → 13_034_431). */
export function xpForLevel(level: number): number {
  if (!Number.isInteger(level) || level < 1) {
    throw new RangeError(`level must be an integer >= 1, got ${level}`);
  }
  if (level > MAX_LEVEL) {
    throw new RangeError(`level must be <= ${MAX_LEVEL}, got ${level}`);
  }
  return XP_TABLE[level]!;
}

/** Highest level achievable with the given cumulative XP (clamped 1–99). */
export function levelForXp(xp: number): number {
  if (!Number.isFinite(xp) || xp < 0) {
    throw new RangeError(`xp must be a non-negative number, got ${xp}`);
  }
  const clamped = Math.min(Math.floor(xp), MAX_XP);
  let level = 1;
  for (let l = 1; l <= MAX_LEVEL; l++) {
    if (XP_TABLE[l]! <= clamped) level = l;
    else break;
  }
  return level;
}

/** XP still needed to reach the next level (1 at max level). */
export function xpToNextLevel(level: number, currentXp: number): number {
  if (level >= MAX_LEVEL) return 1;
  const next = xpForLevel(level + 1);
  return Math.max(1, next - currentXp);
}
