import { z } from "zod";
import {
  CharacterIdSchema,
  ItemInstanceIdSchema,
  WorldIdSchema,
} from "./ids.js";
export { Vec3Schema } from "./worlds.js";
import { Vec3Schema } from "./worlds.js";

export const ItemStackSchema = z.object({
  instanceId: ItemInstanceIdSchema,
  templateId: z.string().min(1),
  qty: z.number().int().positive(),
  meta: z.record(z.unknown()).optional(),
});

export const InventorySnapshotSchema = z.object({
  characterId: CharacterIdSchema,
  copper: z.number().int().nonnegative(),
  items: z.array(ItemStackSchema),
  revision: z.number().int().nonnegative(),
});

export const PositionUpdateRequestSchema = z.object({
  characterId: CharacterIdSchema,
  worldId: WorldIdSchema,
  position: Vec3Schema,
  clientTs: z.number().int().nonnegative(),
});

export const PositionValidationResultSchema = z.object({
  accepted: z.boolean(),
  correctedPosition: Vec3Schema.optional(),
  reason: z.string().optional(),
});

export const DropRollRequestSchema = z.object({
  characterId: CharacterIdSchema,
  worldId: WorldIdSchema,
  encounterId: z.string().uuid(),
  lootTableId: z.string().min(1),
});

export const DropRollResultSchema = z.object({
  granted: z.array(ItemStackSchema),
  inventoryRevision: z.number().int().nonnegative(),
});

export const InventoryMutationRequestSchema = z.object({
  characterId: CharacterIdSchema,
  expectedRevision: z.number().int().nonnegative(),
  ops: z.array(
    z.discriminatedUnion("op", [
      z.object({
        op: z.literal("remove"),
        instanceId: ItemInstanceIdSchema,
        qty: z.number().int().positive(),
      }),
      z.object({
        op: z.literal("add"),
        templateId: z.string().min(1),
        qty: z.number().int().positive(),
        meta: z.record(z.unknown()).optional(),
      }),
      z.object({
        op: z.literal("move_copper"),
        delta: z.number().int(),
      }),
    ]),
  ),
  reason: z.enum([
    "trade",
    "shop",
    "ge",
    "drop",
    "quest",
    "admin",
    "consume",
  ]),
});

export type ItemStack = z.infer<typeof ItemStackSchema>;
export type InventorySnapshot = z.infer<typeof InventorySnapshotSchema>;
export type PositionUpdateRequest = z.infer<typeof PositionUpdateRequestSchema>;
export type PositionValidationResult = z.infer<
  typeof PositionValidationResultSchema
>;
export type DropRollRequest = z.infer<typeof DropRollRequestSchema>;
export type DropRollResult = z.infer<typeof DropRollResultSchema>;
export type InventoryMutationRequest = z.infer<
  typeof InventoryMutationRequestSchema
>;
