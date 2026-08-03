import { randomUUID } from "node:crypto";
import type {
  InventoryMutationRequest,
  InventorySnapshot,
  ItemStack,
} from "@skyrim-forge/protocol";
import { ForgeError } from "@skyrim-forge/shared";

export type SeedInventoryInput = {
  characterId: string;
  copper?: number;
  items?: Array<{
    templateId: string;
    qty: number;
    meta?: Record<string, unknown>;
    instanceId?: string;
  }>;
  revision?: number;
};

export class InventoryStore {
  private readonly byCharacter = new Map<string, InventorySnapshot>();

  get(characterId: string): InventorySnapshot {
    const existing = this.byCharacter.get(characterId);
    if (existing) return cloneSnapshot(existing);
    return {
      characterId,
      copper: 0,
      items: [],
      revision: 0,
    };
  }

  seed(input: SeedInventoryInput): InventorySnapshot {
    const items: ItemStack[] = (input.items ?? []).map((item) => ({
      instanceId: item.instanceId ?? randomUUID(),
      templateId: item.templateId,
      qty: item.qty,
      meta: item.meta,
    }));
    const snapshot: InventorySnapshot = {
      characterId: input.characterId,
      copper: input.copper ?? 0,
      items,
      revision: input.revision ?? 0,
    };
    this.byCharacter.set(input.characterId, snapshot);
    return cloneSnapshot(snapshot);
  }

  mutate(req: InventoryMutationRequest): InventorySnapshot {
    const current = this.byCharacter.get(req.characterId) ?? {
      characterId: req.characterId,
      copper: 0,
      items: [] as ItemStack[],
      revision: 0,
    };

    if (req.expectedRevision !== current.revision) {
      throw new ForgeError(
        "REVISION_CONFLICT",
        `expected revision ${req.expectedRevision}, have ${current.revision}`,
        409,
        { expectedRevision: req.expectedRevision, actualRevision: current.revision },
      );
    }

    const next: InventorySnapshot = {
      characterId: current.characterId,
      copper: current.copper,
      items: current.items.map((i) => ({ ...i, meta: i.meta ? { ...i.meta } : undefined })),
      revision: current.revision,
    };

    for (const op of req.ops) {
      switch (op.op) {
        case "add": {
          next.items.push({
            instanceId: randomUUID(),
            templateId: op.templateId,
            qty: op.qty,
            meta: op.meta,
          });
          break;
        }
        case "remove": {
          const idx = next.items.findIndex((i) => i.instanceId === op.instanceId);
          if (idx < 0) {
            throw new ForgeError(
              "ITEM_NOT_FOUND",
              `instance ${op.instanceId} not in inventory`,
              400,
            );
          }
          const stack = next.items[idx]!;
          if (stack.qty < op.qty) {
            throw new ForgeError(
              "INSUFFICIENT_QTY",
              `need ${op.qty}, have ${stack.qty}`,
              400,
            );
          }
          if (stack.qty === op.qty) {
            next.items.splice(idx, 1);
          } else {
            next.items[idx] = { ...stack, qty: stack.qty - op.qty };
          }
          break;
        }
        case "move_copper": {
          const copper = next.copper + op.delta;
          if (copper < 0) {
            throw new ForgeError(
              "INSUFFICIENT_COPPER",
              `copper would be ${copper}`,
              400,
            );
          }
          next.copper = copper;
          break;
        }
        default: {
          const _exhaustive: never = op;
          throw new ForgeError("UNKNOWN_OP", `unsupported op`, 400, _exhaustive);
        }
      }
    }

    next.revision = current.revision + 1;
    this.byCharacter.set(req.characterId, next);
    return cloneSnapshot(next);
  }

  /** Grant items from a server loot roll; returns snapshot + the stacks actually added. */
  grantItems(
    characterId: string,
    grants: Array<{ templateId: string; qty: number; meta?: Record<string, unknown> }>,
  ): { snapshot: InventorySnapshot; granted: ItemStack[] } {
    if (grants.length === 0) {
      const snapshot = this.get(characterId);
      return { snapshot, granted: [] };
    }
    const beforeCount = this.get(characterId).items.length;
    const snapshot = this.mutate({
      characterId,
      expectedRevision: this.get(characterId).revision,
      ops: grants.map((g) => ({
        op: "add" as const,
        templateId: g.templateId,
        qty: g.qty,
        meta: g.meta,
      })),
      reason: "drop",
    });
    const granted = snapshot.items.slice(beforeCount);
    return { snapshot, granted };
  }
}

function cloneSnapshot(s: InventorySnapshot): InventorySnapshot {
  return {
    characterId: s.characterId,
    copper: s.copper,
    revision: s.revision,
    items: s.items.map((i) => ({
      ...i,
      meta: i.meta ? { ...i.meta } : undefined,
    })),
  };
}
