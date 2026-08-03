import type { ItemStack } from "@skyrim-forge/protocol";
import { ForgeError } from "@skyrim-forge/shared";
import { randomUUID } from "node:crypto";

export type LootEntry = {
  templateId: string;
  weight: number;
  minQty: number;
  maxQty: number;
};

export type LootTable = {
  id: string;
  /** Always grant these (no roll). */
  guaranteed?: Array<{ templateId: string; qty: number }>;
  /** Weighted optional rolls; each entry rolled independently if weight > 0. */
  entries: LootEntry[];
  /** How many weighted picks from `entries` (with replacement by weight). */
  rolls: number;
};

/** Sample loot tables — never trust client-supplied grants. */
export const LOOT_TABLES: Record<string, LootTable> = {
  bandit_melee: {
    id: "bandit_melee",
    guaranteed: [{ templateId: "gold_septim_pile", qty: 1 }],
    rolls: 1,
    entries: [
      { templateId: "iron_sword", weight: 40, minQty: 1, maxQty: 1 },
      { templateId: "leather_armor", weight: 30, minQty: 1, maxQty: 1 },
      { templateId: "lockpick", weight: 25, minQty: 1, maxQty: 3 },
      { templateId: "nothing", weight: 5, minQty: 0, maxQty: 0 },
    ],
  },
  dragon_boss: {
    id: "dragon_boss",
    guaranteed: [
      { templateId: "dragon_bone", qty: 1 },
      { templateId: "dragon_scale", qty: 2 },
    ],
    rolls: 2,
    entries: [
      { templateId: "dragon_heartscale", weight: 20, minQty: 1, maxQty: 1 },
      { templateId: "ebony_ingot", weight: 35, minQty: 1, maxQty: 3 },
      { templateId: "soul_gem_grand", weight: 25, minQty: 1, maxQty: 2 },
      { templateId: "gold_septim_pile", weight: 20, minQty: 5, maxQty: 15 },
    ],
  },
  alchemy_flask: {
    id: "alchemy_flask",
    rolls: 2,
    entries: [
      { templateId: "ingredient_wheat", weight: 30, minQty: 1, maxQty: 4 },
      { templateId: "ingredient_blue_mountain_flower", weight: 25, minQty: 1, maxQty: 3 },
      { templateId: "potion_restore_health", weight: 20, minQty: 1, maxQty: 2 },
      { templateId: "empty_flask", weight: 25, minQty: 1, maxQty: 2 },
    ],
  },
};

/**
 * Mulberry32 — deterministic PRNG for encounter-seeded loot.
 * Same encounterId + lootTableId ⇒ same rolls (anti re-roll farming when combined with dedupe).
 */
export function mulberry32(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashSeed(parts: string[]): number {
  let h = 2166136261;
  for (const p of parts) {
    for (let i = 0; i < p.length; i++) {
      h ^= p.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    h ^= 0xff;
  }
  return h >>> 0;
}

export function rollLootTable(
  table: LootTable,
  rng: () => number,
): ItemStack[] {
  const granted: ItemStack[] = [];

  for (const g of table.guaranteed ?? []) {
    if (g.qty > 0) {
      granted.push({
        instanceId: randomUUID(),
        templateId: g.templateId,
        qty: g.qty,
      });
    }
  }

  const totalWeight = table.entries.reduce((s, e) => s + e.weight, 0);
  if (totalWeight <= 0 || table.rolls <= 0) {
    return granted;
  }

  for (let i = 0; i < table.rolls; i++) {
    const pick = pickWeighted(table.entries, totalWeight, rng);
    if (!pick || pick.templateId === "nothing" || pick.maxQty <= 0) continue;
    const span = pick.maxQty - pick.minQty + 1;
    const qty = pick.minQty + Math.floor(rng() * span);
    if (qty <= 0) continue;
    granted.push({
      instanceId: randomUUID(),
      templateId: pick.templateId,
      qty,
    });
  }

  return granted;
}

function pickWeighted(
  entries: LootEntry[],
  totalWeight: number,
  rng: () => number,
): LootEntry | undefined {
  let r = rng() * totalWeight;
  for (const e of entries) {
    r -= e.weight;
    if (r <= 0) return e;
  }
  return entries[entries.length - 1];
}

export class DropService {
  private readonly consumedEncounters = new Set<string>();

  constructor(private readonly tables: Record<string, LootTable> = LOOT_TABLES) {}

  roll(lootTableId: string, encounterId: string): ItemStack[] {
    if (this.consumedEncounters.has(encounterId)) {
      throw new ForgeError(
        "ENCOUNTER_ALREADY_ROLLED",
        `encounter ${encounterId} already consumed`,
        409,
      );
    }
    const table = this.tables[lootTableId];
    if (!table) {
      throw new ForgeError(
        "UNKNOWN_LOOT_TABLE",
        `loot table ${lootTableId} not found`,
        404,
      );
    }

    const seed = hashSeed([encounterId, lootTableId]);
    const rng = mulberry32(seed);
    const granted = rollLootTable(table, rng);

    // Bound: never more stacks than rolls + guaranteed, and qty within table maxes.
    assertBounded(granted, table);

    this.consumedEncounters.add(encounterId);
    return granted;
  }

  /** Test helper — clear encounter dedupe. */
  resetEncounters(): void {
    this.consumedEncounters.clear();
  }
}

function assertBounded(granted: ItemStack[], table: LootTable): void {
  const maxStacks =
    (table.guaranteed?.length ?? 0) + table.rolls;
  if (granted.length > maxStacks) {
    throw new ForgeError("LOOT_UNBOUNDED", "roll produced too many stacks", 500);
  }
  const maxQtyByTemplate = new Map<string, number>();
  for (const g of table.guaranteed ?? []) {
    maxQtyByTemplate.set(
      g.templateId,
      (maxQtyByTemplate.get(g.templateId) ?? 0) + g.qty,
    );
  }
  for (const e of table.entries) {
    // Worst case: every roll picks this entry at maxQty
    maxQtyByTemplate.set(
      e.templateId,
      (maxQtyByTemplate.get(e.templateId) ?? 0) + e.maxQty * table.rolls,
    );
  }
  for (const stack of granted) {
    const cap = maxQtyByTemplate.get(stack.templateId) ?? 0;
    if (stack.qty > cap) {
      throw new ForgeError(
        "LOOT_UNBOUNDED",
        `qty ${stack.qty} exceeds table bound ${cap} for ${stack.templateId}`,
        500,
      );
    }
  }
}
