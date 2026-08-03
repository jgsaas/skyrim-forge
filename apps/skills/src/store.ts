import {
  SkillIdSchema,
  type CharacterSkills,
  type SkillId,
  type SkillState,
} from "@skyrim-forge/protocol";
import { xpForLevel, levelForXp, xpToNextLevel, MAX_LEVEL, MAX_XP } from "./xp-curve.js";

const ALL_SKILLS = SkillIdSchema.options;

function makeSkillState(skillId: SkillId, xp = 0): SkillState {
  const clampedXp = Math.min(Math.max(0, Math.floor(xp)), MAX_XP);
  const level = levelForXp(clampedXp);
  return {
    skillId,
    level,
    xp: clampedXp,
    xpToNext: xpToNextLevel(level, clampedXp),
  };
}

function initCharacter(characterId: string): CharacterSkills {
  const skills = ALL_SKILLS.map((skillId) => makeSkillState(skillId, 0));
  return {
    characterId,
    skills,
    totalLevel: skills.reduce((sum, s) => sum + s.level, 0),
  };
}

export type AwardResult = {
  skillId: SkillId;
  xpAwarded: number;
  levelBefore: number;
  levelAfter: number;
  leveledUp: boolean;
  character: CharacterSkills;
};

/** In-memory character skill store. Characters are created lazily at level 1. */
export class SkillStore {
  private readonly byCharacter = new Map<string, CharacterSkills>();

  getOrCreate(characterId: string): CharacterSkills {
    let row = this.byCharacter.get(characterId);
    if (!row) {
      row = initCharacter(characterId);
      this.byCharacter.set(characterId, row);
    }
    return structuredClone(row);
  }

  awardXp(characterId: string, skillId: SkillId, baseXp: number): AwardResult {
    let row = this.byCharacter.get(characterId);
    if (!row) {
      row = initCharacter(characterId);
      this.byCharacter.set(characterId, row);
    }

    const skill = row.skills.find((s) => s.skillId === skillId);
    if (!skill) {
      throw new Error(`Unknown skill ${skillId}`);
    }

    const levelBefore = skill.level;
    const beforeXp = skill.xp;
    const awarded = Math.max(0, Math.floor(baseXp));
    const newXp = Math.min(MAX_XP, beforeXp + awarded);
    const updated = makeSkillState(skillId, newXp);
    Object.assign(skill, updated);

    row.totalLevel = row.skills.reduce((sum, s) => sum + s.level, 0);
    this.byCharacter.set(characterId, row);

    return {
      skillId,
      xpAwarded: newXp - beforeXp,
      levelBefore,
      levelAfter: skill.level,
      leveledUp: skill.level > levelBefore,
      character: structuredClone(row),
    };
  }

  /** Test helper: reset all state. */
  clear(): void {
    this.byCharacter.clear();
  }

  /** Test helper: set exact XP for a skill. */
  setSkillXp(characterId: string, skillId: SkillId, xp: number): SkillState {
    let row = this.byCharacter.get(characterId);
    if (!row) {
      row = initCharacter(characterId);
      this.byCharacter.set(characterId, row);
    }
    const skill = row.skills.find((s) => s.skillId === skillId)!;
    Object.assign(skill, makeSkillState(skillId, xp));
    row.totalLevel = row.skills.reduce((sum, s) => sum + s.level, 0);
    return structuredClone(skill);
  }
}

export { xpForLevel, MAX_LEVEL };
