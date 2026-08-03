import { z } from "zod";
import { CharacterIdSchema, ListingIdSchema } from "./ids.js";
import { ItemStackSchema } from "./authority.js";

export const ShopSpecializationSchema = z.enum([
  "general",
  "weapons",
  "armor",
  "alchemy",
  "enchanting",
  "food",
  "magic",
]);

export const NpcShopSchema = z.object({
  shopId: z.string().min(1),
  name: z.string(),
  specialization: ShopSpecializationSchema,
  /** Buy-from-player rate multiplier in basis points (10000 = 100%) */
  buyRateBps: z.number().int().nonnegative(),
  /** Sell-to-player rate multiplier in basis points */
  sellRateBps: z.number().int().nonnegative(),
  inventory: z.array(ItemStackSchema),
});

export const ShopBuyRequestSchema = z.object({
  shopId: z.string().min(1),
  characterId: CharacterIdSchema,
  templateId: z.string().min(1),
  qty: z.number().int().positive(),
});

export const ShopSellRequestSchema = z.object({
  shopId: z.string().min(1),
  characterId: CharacterIdSchema,
  instanceId: z.string().uuid(),
  qty: z.number().int().positive(),
});

export const GeListingSideSchema = z.enum(["buy", "sell"]);

export const GeListingSchema = z.object({
  id: ListingIdSchema,
  characterId: CharacterIdSchema,
  side: GeListingSideSchema,
  templateId: z.string().min(1),
  qty: z.number().int().positive(),
  priceCopperEach: z.number().int().positive(),
  createdAt: z.string().datetime(),
  status: z.enum(["open", "partial", "filled", "cancelled"]),
});

export const GeCreateListingRequestSchema = z.object({
  side: GeListingSideSchema,
  templateId: z.string().min(1),
  qty: z.number().int().positive(),
  priceCopperEach: z.number().int().positive(),
  /** Required for sell listings */
  instanceId: z.string().uuid().optional(),
});

export type NpcShop = z.infer<typeof NpcShopSchema>;
export type ShopBuyRequest = z.infer<typeof ShopBuyRequestSchema>;
export type ShopSellRequest = z.infer<typeof ShopSellRequestSchema>;
export type GeListing = z.infer<typeof GeListingSchema>;
export type GeCreateListingRequest = z.infer<typeof GeCreateListingRequestSchema>;
