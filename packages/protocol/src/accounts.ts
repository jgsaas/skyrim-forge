import { z } from "zod";
import { AccountIdSchema, CharacterIdSchema } from "./ids.js";

export const RegisterRequestSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(128),
});

export const LoginRequestSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const AuthTokensSchema = z.object({
  accessToken: z.string(),
  refreshToken: z.string(),
  expiresInSec: z.number().int().positive(),
});

export const AccountSummarySchema = z.object({
  id: AccountIdSchema,
  email: z.string().email(),
  creditCents: z.number().int().nonnegative(),
  remainingTicks: z.number().int().nonnegative(),
  characterId: CharacterIdSchema.nullable(),
  createdAt: z.string().datetime(),
});

export const TopUpRequestSchema = z.object({
  /** Mock provider amount in USD cents */
  amountCents: z.number().int().positive().max(100_000),
  provider: z.literal("mock").default("mock"),
});

export const BillingTickSchema = z.object({
  accountId: AccountIdSchema,
  tickStartedAt: z.string().datetime(),
  tickSeconds: z.literal(360),
  chargedCents: z.number().int().nonnegative(),
  remainingTicks: z.number().int().nonnegative(),
});

export type RegisterRequest = z.infer<typeof RegisterRequestSchema>;
export type LoginRequest = z.infer<typeof LoginRequestSchema>;
export type AuthTokens = z.infer<typeof AuthTokensSchema>;
export type AccountSummary = z.infer<typeof AccountSummarySchema>;
export type TopUpRequest = z.infer<typeof TopUpRequestSchema>;
export type BillingTick = z.infer<typeof BillingTickSchema>;
