import { z } from "zod";
import {
  CharacterIdSchema,
  GuildIdSchema,
  TradeIdSchema,
} from "./ids.js";
import { ItemStackSchema } from "./authority.js";

export const ChatChannelSchema = z.enum([
  "local",
  "yell",
  "whisper",
  "guild",
  "world",
  "system",
]);

export const ChatMessageSchema = z.object({
  id: z.string().uuid(),
  channel: ChatChannelSchema,
  fromCharacterId: CharacterIdSchema,
  toCharacterId: CharacterIdSchema.optional(),
  guildId: GuildIdSchema.optional(),
  body: z.string().min(1).max(500),
  /** Controller boilerplate phrase id, if used */
  boilerplateId: z.string().optional(),
  createdAt: z.string().datetime(),
});

export const SendChatRequestSchema = z.object({
  channel: ChatChannelSchema,
  body: z.string().min(1).max(500),
  toCharacterId: CharacterIdSchema.optional(),
  boilerplateId: z.string().optional(),
});

export const VoiceRangeSchema = z.enum(["whisper", "local", "yell"]);

export const VoicePresenceSchema = z.object({
  characterId: CharacterIdSchema,
  discordUserId: z.string().optional(),
  range: VoiceRangeSchema,
  /** Stub: Discord channel / session binding */
  sessionToken: z.string().optional(),
});

export const TradeOfferSchema = z.object({
  tradeId: TradeIdSchema,
  initiatorId: CharacterIdSchema,
  partnerId: CharacterIdSchema,
  initiatorItems: z.array(ItemStackSchema),
  partnerItems: z.array(ItemStackSchema),
  initiatorCopper: z.number().int().nonnegative(),
  partnerCopper: z.number().int().nonnegative(),
  initiatorReady: z.boolean(),
  partnerReady: z.boolean(),
  status: z.enum(["open", "locked", "completed", "cancelled"]),
});

export const GuildSummarySchema = z.object({
  id: GuildIdSchema,
  name: z.string().min(2).max(32),
  memberCount: z.number().int().nonnegative(),
});

export type ChatChannel = z.infer<typeof ChatChannelSchema>;
export type ChatMessage = z.infer<typeof ChatMessageSchema>;
export type SendChatRequest = z.infer<typeof SendChatRequestSchema>;
export type VoiceRange = z.infer<typeof VoiceRangeSchema>;
export type TradeOffer = z.infer<typeof TradeOfferSchema>;
export type GuildSummary = z.infer<typeof GuildSummarySchema>;
