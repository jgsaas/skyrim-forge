import { randomUUID } from "node:crypto";
import type {
  GeListing,
  ItemStack,
  NpcShop,
  ShopSpecialization,
} from "@skyrim-forge/protocol";
import { ForgeError, nowIso } from "@skyrim-forge/shared";

/** Catalog base prices in copper (1 septim = 100 copper). */
export const ITEM_BASE_PRICE_COPPER: Record<string, number> = {
  iron_sword: 4500,
  steel_sword: 9000,
  iron_armor: 12000,
  leather_armor: 6000,
  health_potion: 800,
  magicka_potion: 800,
  soul_gem_petty: 1500,
  fireball_tome: 20000,
  bread: 50,
  cheese_wheel: 200,
  iron_ore: 300,
  gold_ring: 7500,
};

/** Template → shop specialization category (general accepts all). */
export const ITEM_SPECIALIZATION: Record<string, ShopSpecialization> = {
  iron_sword: "weapons",
  steel_sword: "weapons",
  iron_armor: "armor",
  leather_armor: "armor",
  health_potion: "alchemy",
  magicka_potion: "alchemy",
  soul_gem_petty: "enchanting",
  fireball_tome: "magic",
  bread: "food",
  cheese_wheel: "food",
  iron_ore: "general",
  gold_ring: "general",
};

const BPS = 10_000;

export function priceFromBps(baseCopper: number, rateBps: number): number {
  return Math.max(1, Math.floor((baseCopper * rateBps) / BPS));
}

export function basePrice(templateId: string): number {
  const p = ITEM_BASE_PRICE_COPPER[templateId];
  if (p === undefined) {
    throw new ForgeError(
      "UNKNOWN_TEMPLATE",
      `No catalog price for template ${templateId}`,
      400,
    );
  }
  return p;
}

export function shopAcceptsItem(
  specialization: ShopSpecialization,
  templateId: string,
): boolean {
  if (specialization === "general") return true;
  const cat = ITEM_SPECIALIZATION[templateId] ?? "general";
  return cat === specialization;
}

function seedInventory(templateIds: string[]): ItemStack[] {
  return templateIds.map((templateId) => ({
    instanceId: randomUUID(),
    templateId,
    qty: 25,
  }));
}

export function defaultShops(): NpcShop[] {
  return [
    {
      shopId: "whiterun-general",
      name: "Belethor's General Goods",
      specialization: "general",
      /** General store buys everything at a steep discount. */
      buyRateBps: 3000,
      sellRateBps: 11_000,
      inventory: seedInventory([
        "bread",
        "cheese_wheel",
        "iron_ore",
        "health_potion",
        "iron_sword",
      ]),
    },
    {
      shopId: "whiterun-weapons",
      name: "Warmaiden's",
      specialization: "weapons",
      buyRateBps: 5500,
      sellRateBps: 12_000,
      inventory: seedInventory(["iron_sword", "steel_sword"]),
    },
    {
      shopId: "whiterun-armor",
      name: "Adrianne's Armor",
      specialization: "armor",
      buyRateBps: 5500,
      sellRateBps: 12_000,
      inventory: seedInventory(["iron_armor", "leather_armor"]),
    },
    {
      shopId: "whiterun-alchemy",
      name: "Arcadia's Cauldron",
      specialization: "alchemy",
      buyRateBps: 5000,
      sellRateBps: 13_000,
      inventory: seedInventory(["health_potion", "magicka_potion"]),
    },
    {
      shopId: "winterhold-enchanting",
      name: "College Enchanter",
      specialization: "enchanting",
      buyRateBps: 4500,
      sellRateBps: 14_000,
      inventory: seedInventory(["soul_gem_petty"]),
    },
    {
      shopId: "riften-food",
      name: "The Bee and Barb Pantry",
      specialization: "food",
      buyRateBps: 4000,
      sellRateBps: 10_500,
      inventory: seedInventory(["bread", "cheese_wheel"]),
    },
    {
      shopId: "winterhold-magic",
      name: "Faralda's Tomes",
      specialization: "magic",
      buyRateBps: 4000,
      sellRateBps: 15_000,
      inventory: seedInventory(["fireball_tome"]),
    },
  ];
}

export interface ShopBuyResult {
  shopId: string;
  characterId: string;
  templateId: string;
  qty: number;
  unitPriceCopper: number;
  totalCopper: number;
  /** Integration: authority must debit copper + grant item (reason=shop). */
  authorityHook: {
    note: string;
    reason: "shop";
    characterId: string;
    ops: Array<
      | { op: "add"; templateId: string; qty: number }
      | { op: "move_copper"; delta: number }
    >;
  };
}

export interface ShopSellResult {
  shopId: string;
  characterId: string;
  templateId: string;
  instanceId: string;
  qty: number;
  unitPriceCopper: number;
  totalCopper: number;
  authorityHook: {
    note: string;
    reason: "shop";
    characterId: string;
    ops: Array<
      | { op: "remove"; instanceId: string; qty: number }
      | { op: "move_copper"; delta: number }
    >;
  };
}

export interface GeMatchFill {
  listingId: string;
  counterpartyListingId: string;
  templateId: string;
  qty: number;
  priceCopperEach: number;
  buyerCharacterId: string;
  sellerCharacterId: string;
}

export class EconomyStore {
  private shops = new Map<string, NpcShop>();
  private listings = new Map<string, GeListing>();
  private fills: GeMatchFill[] = [];

  constructor(seed: NpcShop[] = defaultShops()) {
    for (const s of seed) {
      this.shops.set(s.shopId, structuredClone(s));
    }
  }

  listShops(): NpcShop[] {
    return [...this.shops.values()].map((s) => structuredClone(s));
  }

  getShop(shopId: string): NpcShop {
    const shop = this.shops.get(shopId);
    if (!shop) {
      throw new ForgeError("SHOP_NOT_FOUND", `Shop ${shopId} not found`, 404);
    }
    return structuredClone(shop);
  }

  buyFromShop(
    shopId: string,
    characterId: string,
    templateId: string,
    qty: number,
  ): ShopBuyResult {
    const shop = this.shops.get(shopId);
    if (!shop) {
      throw new ForgeError("SHOP_NOT_FOUND", `Shop ${shopId} not found`, 404);
    }
    if (!shopAcceptsItem(shop.specialization, templateId)) {
      throw new ForgeError(
        "SHOP_SPECIALIZATION",
        `${shop.name} does not sell ${templateId}`,
        400,
      );
    }
    const stack = shop.inventory.find((i) => i.templateId === templateId);
    if (!stack || stack.qty < qty) {
      throw new ForgeError(
        "SHOP_OUT_OF_STOCK",
        `Insufficient stock of ${templateId}`,
        409,
      );
    }
    const unit = priceFromBps(basePrice(templateId), shop.sellRateBps);
    const total = unit * qty;
    stack.qty -= qty;
    if (stack.qty === 0) {
      shop.inventory = shop.inventory.filter((i) => i.instanceId !== stack.instanceId);
    }
    return {
      shopId,
      characterId,
      templateId,
      qty,
      unitPriceCopper: unit,
      totalCopper: total,
      authorityHook: {
        note: "Authority must apply inventory mutation (reason=shop): debit copper, add purchased stack.",
        reason: "shop",
        characterId,
        ops: [
          { op: "move_copper", delta: -total },
          { op: "add", templateId, qty },
        ],
      },
    };
  }

  sellToShop(
    shopId: string,
    characterId: string,
    instanceId: string,
    templateId: string,
    qty: number,
  ): ShopSellResult {
    const shop = this.shops.get(shopId);
    if (!shop) {
      throw new ForgeError("SHOP_NOT_FOUND", `Shop ${shopId} not found`, 404);
    }
    if (!shopAcceptsItem(shop.specialization, templateId)) {
      throw new ForgeError(
        "SHOP_SPECIALIZATION",
        `${shop.name} does not buy ${templateId} (specialization=${shop.specialization})`,
        400,
      );
    }
    const unit = priceFromBps(basePrice(templateId), shop.buyRateBps);
    const total = unit * qty;
    const existing = shop.inventory.find((i) => i.templateId === templateId);
    if (existing) {
      existing.qty += qty;
    } else {
      shop.inventory.push({
        instanceId: randomUUID(),
        templateId,
        qty,
      });
    }
    return {
      shopId,
      characterId,
      templateId,
      instanceId,
      qty,
      unitPriceCopper: unit,
      totalCopper: total,
      authorityHook: {
        note: "Authority must apply inventory mutation (reason=shop): remove sold stack, credit copper.",
        reason: "shop",
        characterId,
        ops: [
          { op: "remove", instanceId, qty },
          { op: "move_copper", delta: total },
        ],
      },
    };
  }

  listGe(status?: GeListing["status"]): GeListing[] {
    const all = [...this.listings.values()];
    const filtered = status ? all.filter((l) => l.status === status) : all;
    return filtered
      .map((l) => structuredClone(l))
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }

  createGeListing(input: {
    characterId: string;
    side: "buy" | "sell";
    templateId: string;
    qty: number;
    priceCopperEach: number;
    instanceId?: string;
  }): { listing: GeListing; fills: GeMatchFill[] } {
    if (input.side === "sell" && !input.instanceId) {
      throw new ForgeError(
        "INSTANCE_REQUIRED",
        "Sell listings require instanceId",
        400,
      );
    }
    // Validate catalog awareness (unknown templates rejected).
    basePrice(input.templateId);

    const listing: GeListing = {
      id: randomUUID(),
      characterId: input.characterId,
      side: input.side,
      templateId: input.templateId,
      qty: input.qty,
      priceCopperEach: input.priceCopperEach,
      createdAt: nowIso(),
      status: "open",
    };
    this.listings.set(listing.id, listing);
    const fills = this.matchListing(listing);
    return {
      listing: structuredClone(listing),
      fills: fills.map((f) => ({ ...f })),
    };
  }

  cancelGeListing(listingId: string, characterId: string): GeListing {
    const listing = this.listings.get(listingId);
    if (!listing) {
      throw new ForgeError("LISTING_NOT_FOUND", "Listing not found", 404);
    }
    if (listing.characterId !== characterId) {
      throw new ForgeError(
        "NOT_LISTING_OWNER",
        "Only the listing owner can cancel",
        403,
      );
    }
    if (listing.status === "filled" || listing.status === "cancelled") {
      throw new ForgeError(
        "LISTING_CLOSED",
        `Listing already ${listing.status}`,
        409,
      );
    }
    listing.status = "cancelled";
    return structuredClone(listing);
  }

  getFills(): GeMatchFill[] {
    return this.fills.map((f) => ({ ...f }));
  }

  /**
   * Simple match: buy lifts cheapest sell ≤ buy price;
   * sell hits highest buy ≥ sell price. Fill price = resting order's price.
   */
  private matchListing(incoming: GeListing): GeMatchFill[] {
    const fills: GeMatchFill[] = [];
    while (incoming.qty > 0 && (incoming.status === "open" || incoming.status === "partial")) {
      const opposite = this.findBestMatch(incoming);
      if (!opposite) break;

      const qty = Math.min(incoming.qty, opposite.qty);
      const priceCopperEach = opposite.priceCopperEach;
      const buyerCharacterId =
        incoming.side === "buy" ? incoming.characterId : opposite.characterId;
      const sellerCharacterId =
        incoming.side === "sell" ? incoming.characterId : opposite.characterId;

      const fill: GeMatchFill = {
        listingId: incoming.id,
        counterpartyListingId: opposite.id,
        templateId: incoming.templateId,
        qty,
        priceCopperEach,
        buyerCharacterId,
        sellerCharacterId,
      };
      fills.push(fill);
      this.fills.push(fill);

      incoming.qty -= qty;
      opposite.qty -= qty;
      this.touchStatus(incoming);
      this.touchStatus(opposite);
    }
    return fills;
  }

  private findBestMatch(incoming: GeListing): GeListing | undefined {
    const candidates = [...this.listings.values()].filter((l) => {
      if (l.id === incoming.id) return false;
      if (l.status !== "open" && l.status !== "partial") return false;
      if (l.templateId !== incoming.templateId) return false;
      if (l.characterId === incoming.characterId) return false;
      if (incoming.side === "buy") {
        return l.side === "sell" && l.priceCopperEach <= incoming.priceCopperEach;
      }
      return l.side === "buy" && l.priceCopperEach >= incoming.priceCopperEach;
    });
    if (candidates.length === 0) return undefined;
    candidates.sort((a, b) => {
      if (incoming.side === "buy") {
        // Cheapest sell first, then oldest.
        if (a.priceCopperEach !== b.priceCopperEach) {
          return a.priceCopperEach - b.priceCopperEach;
        }
      } else if (a.priceCopperEach !== b.priceCopperEach) {
        // Highest buy first.
        return b.priceCopperEach - a.priceCopperEach;
      }
      return a.createdAt.localeCompare(b.createdAt);
    });
    return candidates[0];
  }

  private touchStatus(listing: GeListing): void {
    if (listing.qty === 0) {
      listing.status = "filled";
    } else if (listing.status === "open") {
      listing.status = "partial";
    }
  }
}
