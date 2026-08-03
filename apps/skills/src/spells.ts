import type { SkillId } from "@skyrim-forge/protocol";

/** Magic schools that can receive spell-cast XP. */
export type MagicSkillId = Extract<
  SkillId,
  | "alteration"
  | "conjuration"
  | "destruction"
  | "illusion"
  | "restoration"
>;

export type SpellDef = {
  editorId: string;
  name: string;
  skillId: MagicSkillId;
  /** Base XP awarded on a successful validated cast. */
  baseXp: number;
  /** Magicka cost stub (client visual only beyond validation). */
  magickaCost: number;
};

/**
 * Stub catalog keyed by Creation Kit / editor ID.
 * Server validates membership + awards school XP; VFX / projectile stay client-side.
 */
export const SPELL_CATALOG: Record<string, SpellDef> = {
  Flames: {
    editorId: "Flames",
    name: "Flames",
    skillId: "destruction",
    baseXp: 8,
    magickaCost: 14,
  },
  Firebolt: {
    editorId: "Firebolt",
    name: "Firebolt",
    skillId: "destruction",
    baseXp: 16,
    magickaCost: 41,
  },
  Frostbite: {
    editorId: "Frostbite",
    name: "Frostbite",
    skillId: "destruction",
    baseXp: 8,
    magickaCost: 16,
  },
  Sparks: {
    editorId: "Sparks",
    name: "Sparks",
    skillId: "destruction",
    baseXp: 8,
    magickaCost: 18,
  },
  Healing: {
    editorId: "Healing",
    name: "Healing",
    skillId: "restoration",
    baseXp: 10,
    magickaCost: 12,
  },
  FastHealing: {
    editorId: "FastHealing",
    name: "Fast Healing",
    skillId: "restoration",
    baseXp: 18,
    magickaCost: 46,
  },
  Oakflesh: {
    editorId: "Oakflesh",
    name: "Oakflesh",
    skillId: "alteration",
    baseXp: 14,
    magickaCost: 103,
  },
  Stoneflesh: {
    editorId: "Stoneflesh",
    name: "Stoneflesh",
    skillId: "alteration",
    baseXp: 22,
    magickaCost: 194,
  },
  Clairvoyance: {
    editorId: "Clairvoyance",
    name: "Clairvoyance",
    skillId: "alteration",
    baseXp: 6,
    magickaCost: 25,
  },
  BoundSword: {
    editorId: "BoundSword",
    name: "Bound Sword",
    skillId: "conjuration",
    baseXp: 20,
    magickaCost: 93,
  },
  RaiseZombie: {
    editorId: "RaiseZombie",
    name: "Raise Zombie",
    skillId: "conjuration",
    baseXp: 24,
    magickaCost: 107,
  },
  Courage: {
    editorId: "Courage",
    name: "Courage",
    skillId: "illusion",
    baseXp: 12,
    magickaCost: 38,
  },
  Fury: {
    editorId: "Fury",
    name: "Fury",
    skillId: "illusion",
    baseXp: 14,
    magickaCost: 67,
  },
  Muffle: {
    editorId: "Muffle",
    name: "Muffle",
    skillId: "illusion",
    baseXp: 10,
    magickaCost: 49,
  },
};

export type EnchantmentDef = {
  editorId: string;
  name: string;
  /** Base Enchanting XP on successful enchant. */
  baseXp: number;
  /** Minimum Enchanting level (stub gate). */
  minLevel: number;
};

export const ENCHANTMENT_CATALOG: Record<string, EnchantmentDef> = {
  EnchWeaponFireDamage: {
    editorId: "EnchWeaponFireDamage",
    name: "Fire Damage",
    baseXp: 40,
    minLevel: 1,
  },
  EnchWeaponFrostDamage: {
    editorId: "EnchWeaponFrostDamage",
    name: "Frost Damage",
    baseXp: 40,
    minLevel: 1,
  },
  EnchArmorFortifyHealth: {
    editorId: "EnchArmorFortifyHealth",
    name: "Fortify Health",
    baseXp: 55,
    minLevel: 15,
  },
  EnchArmorResistMagic: {
    editorId: "EnchArmorResistMagic",
    name: "Resist Magic",
    baseXp: 70,
    minLevel: 25,
  },
};

export function lookupSpell(editorId: string): SpellDef | undefined {
  return SPELL_CATALOG[editorId];
}

export function lookupEnchantment(editorId: string): EnchantmentDef | undefined {
  return ENCHANTMENT_CATALOG[editorId];
}
