import { z } from "zod";

export const UuidSchema = z.string().uuid();
export const AccountIdSchema = UuidSchema;
export const CharacterIdSchema = UuidSchema;
export const WorldIdSchema = z.string().regex(/^world-\d{2}$/);
export const ItemInstanceIdSchema = UuidSchema;
export const GuildIdSchema = UuidSchema;
export const TradeIdSchema = UuidSchema;
export const ListingIdSchema = UuidSchema;

export type AccountId = z.infer<typeof AccountIdSchema>;
export type CharacterId = z.infer<typeof CharacterIdSchema>;
export type WorldId = z.infer<typeof WorldIdSchema>;
