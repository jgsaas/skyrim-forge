import { z } from "zod";
import { CharacterIdSchema, WorldIdSchema } from "./ids.js";

export const Vec3Schema = z.object({
  x: z.number(),
  y: z.number(),
  z: z.number(),
});

export const WorldInfoSchema = z.object({
  id: WorldIdSchema,
  region: z.string(),
  playerCount: z.number().int().nonnegative(),
  softCap: z.number().int().positive(),
  status: z.enum(["warming", "open", "full", "draining", "offline"]),
});

export const WorldListResponseSchema = z.object({
  worlds: z.array(WorldInfoSchema),
});

export const JoinWorldRequestSchema = z.object({
  worldId: WorldIdSchema,
  characterId: CharacterIdSchema,
});

export const HopWorldRequestSchema = z.object({
  fromWorldId: WorldIdSchema,
  toWorldId: WorldIdSchema,
  characterId: CharacterIdSchema,
});

export const CharacterPresenceSchema = z.object({
  characterId: CharacterIdSchema,
  worldId: WorldIdSchema,
  position: Vec3Schema,
  cellEditorId: z.string().optional(),
  updatedAt: z.string().datetime(),
});

export type Vec3 = z.infer<typeof Vec3Schema>;
export type WorldInfo = z.infer<typeof WorldInfoSchema>;
export type JoinWorldRequest = z.infer<typeof JoinWorldRequestSchema>;
export type HopWorldRequest = z.infer<typeof HopWorldRequestSchema>;
export type CharacterPresence = z.infer<typeof CharacterPresenceSchema>;
