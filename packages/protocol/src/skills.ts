import { z } from "zod";
import { CharacterIdSchema } from "./ids.js";

/** Skyrim SE skills + Forge extensions. */
export const SkillIdSchema = z.enum([
  "alchemy",
  "alteration",
  "archery",
  "block",
  "conjuration",
  "destruction",
  "enchanting",
  "heavyArmor",
  "illusion",
  "lightArmor",
  "lockpicking",
  "oneHanded",
  "pickpocket",
  "restoration",
  "smithing",
  "sneak",
  "speech",
  "twoHanded",
]);

export const SkillStateSchema = z.object({
  skillId: SkillIdSchema,
  level: z.number().int().min(1).max(99),
  xp: z.number().int().nonnegative(),
  xpToNext: z.number().int().positive(),
});

export const CharacterSkillsSchema = z.object({
  characterId: CharacterIdSchema,
  skills: z.array(SkillStateSchema),
  totalLevel: z.number().int().nonnegative(),
});

export const AwardXpRequestSchema = z.object({
  characterId: CharacterIdSchema,
  skillId: SkillIdSchema,
  baseXp: z.number().int().positive(),
  /** Server-only context; clients should not forge this */
  source: z.enum([
    "combat",
    "craft",
    "gather",
    "spell",
    "enchant",
    "quest",
    "admin",
  ]),
  contextId: z.string().optional(),
});

export const AwardXpResultSchema = z.object({
  skillId: SkillIdSchema,
  xpAwarded: z.number().int().nonnegative(),
  levelBefore: z.number().int(),
  levelAfter: z.number().int(),
  leveledUp: z.boolean(),
});

export const SpellCastRequestSchema = z.object({
  characterId: CharacterIdSchema,
  spellEditorId: z.string().min(1),
  targetId: z.string().optional(),
});

export const EnchantRequestSchema = z.object({
  characterId: CharacterIdSchema,
  itemInstanceId: z.string().uuid(),
  enchantmentEditorId: z.string().min(1),
  soulGemInstanceId: z.string().uuid(),
});

export type SkillId = z.infer<typeof SkillIdSchema>;
export type SkillState = z.infer<typeof SkillStateSchema>;
export type CharacterSkills = z.infer<typeof CharacterSkillsSchema>;
export type AwardXpRequest = z.infer<typeof AwardXpRequestSchema>;
export type AwardXpResult = z.infer<typeof AwardXpResultSchema>;
export type SpellCastRequest = z.infer<typeof SpellCastRequestSchema>;
export type EnchantRequest = z.infer<typeof EnchantRequestSchema>;
