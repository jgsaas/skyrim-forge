import { describe, expect, it, beforeEach } from "vitest";
import { SkillStore } from "./store.js";
import { xpForLevel } from "./xp-curve.js";

const CHAR = "11111111-1111-4111-8111-111111111111";

describe("awardXp level-ups", () => {
  let store: SkillStore;

  beforeEach(() => {
    store = new SkillStore();
  });

  it("initializes all skills at level 1 with 0 xp", () => {
    const skills = store.getOrCreate(CHAR);
    expect(skills.skills).toHaveLength(18);
    expect(skills.totalLevel).toBe(18);
    for (const s of skills.skills) {
      expect(s.level).toBe(1);
      expect(s.xp).toBe(0);
      expect(s.xpToNext).toBe(xpForLevel(2));
    }
  });

  it("awards xp without level-up when below next threshold", () => {
    const result = store.awardXp(CHAR, "oneHanded", 50);
    expect(result.xpAwarded).toBe(50);
    expect(result.levelBefore).toBe(1);
    expect(result.levelAfter).toBe(1);
    expect(result.leveledUp).toBe(false);
  });

  it("levels up when crossing the next threshold", () => {
    const result = store.awardXp(CHAR, "destruction", 83);
    expect(result.xpAwarded).toBe(83);
    expect(result.levelBefore).toBe(1);
    expect(result.levelAfter).toBe(2);
    expect(result.leveledUp).toBe(true);

    const state = store.getOrCreate(CHAR);
    const skill = state.skills.find((s) => s.skillId === "destruction")!;
    expect(skill.level).toBe(2);
    expect(skill.xp).toBe(83);
    expect(skill.xpToNext).toBe(xpForLevel(3) - 83);
  });

  it("can multi-level in a single award", () => {
    // 1154 XP is exactly level 10
    const result = store.awardXp(CHAR, "archery", 1154);
    expect(result.levelBefore).toBe(1);
    expect(result.levelAfter).toBe(10);
    expect(result.leveledUp).toBe(true);
  });

  it("caps at level 99 / max XP", () => {
    store.setSkillXp(CHAR, "smithing", 13_034_000);
    const result = store.awardXp(CHAR, "smithing", 1_000_000);
    expect(result.levelAfter).toBe(99);
    expect(result.xpAwarded).toBe(431); // 13034431 - 13034000
    const skill = store.getOrCreate(CHAR).skills.find((s) => s.skillId === "smithing")!;
    expect(skill.xp).toBe(13_034_431);
    expect(skill.xpToNext).toBe(1);
  });
});
