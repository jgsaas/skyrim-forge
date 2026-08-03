import { describe, expect, it, beforeEach } from "vitest";
import { randomUUID } from "node:crypto";
import { buildApp, type AuthorityApp } from "./app.js";
import {
  DropService,
  LOOT_TABLES,
  hashSeed,
  mulberry32,
  rollLootTable,
} from "./drops.js";
import {
  MAX_DELTA_UNITS,
  MAX_SPEED_UNITS_PER_SEC,
  PositionValidator,
} from "./position.js";
import { InventoryStore } from "./inventory.js";
import { ForgeError } from "@skyrim-forge/shared";

const characterId = "11111111-1111-4111-8111-111111111111";
const worldId = "world-01";

describe("inventory mutations", () => {
  let app: AuthorityApp;

  beforeEach(async () => {
    app = await buildApp({ inventory: new InventoryStore() });
  });

  it("rejects stale expectedRevision (optimistic concurrency)", async () => {
    await app.inject({
      method: "POST",
      url: "/inventory/seed",
      payload: {
        characterId,
        copper: 100,
        items: [{ templateId: "iron_sword", qty: 1 }],
        revision: 3,
      },
    });

    const stale = await app.inject({
      method: "POST",
      url: "/inventory/mutate",
      payload: {
        characterId,
        expectedRevision: 0,
        ops: [{ op: "move_copper", delta: 10 }],
        reason: "admin",
      },
    });
    expect(stale.statusCode).toBe(409);
    const body = stale.json() as { code: string };
    expect(body.code).toBe("REVISION_CONFLICT");

    const ok = await app.inject({
      method: "POST",
      url: "/inventory/mutate",
      payload: {
        characterId,
        expectedRevision: 3,
        ops: [{ op: "move_copper", delta: 10 }],
        reason: "admin",
      },
    });
    expect(ok.statusCode).toBe(200);
    const snap = ok.json() as { revision: number; copper: number };
    expect(snap.revision).toBe(4);
    expect(snap.copper).toBe(110);
  });

  it("GET returns empty revision-0 inventory when unset", async () => {
    const res = await app.inject({
      method: "GET",
      url: `/inventory/${characterId}`,
    });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({
      characterId,
      copper: 0,
      items: [],
      revision: 0,
    });
  });
});

describe("position validation", () => {
  it("rejects teleport / speed hacks and returns correctedPosition", () => {
    const validator = new PositionValidator();
    const t0 = 1_000_000;
    validator.setPose(characterId, {
      worldId,
      clientTs: t0,
      position: { x: 0, y: 0, z: 0 },
    });

    const teleport = validator.validate({
      characterId,
      worldId,
      clientTs: t0 + 100,
      position: { x: MAX_DELTA_UNITS + 1, y: 0, z: 0 },
    });
    expect(teleport.accepted).toBe(false);
    expect(teleport.reason).toBe("TELEPORT_REJECTED");
    expect(teleport.correctedPosition).toEqual({ x: 0, y: 0, z: 0 });

    // Legal step first
    const ok = validator.validate({
      characterId,
      worldId,
      clientTs: t0 + 1000,
      position: { x: 100, y: 0, z: 0 },
    });
    expect(ok.accepted).toBe(true);

    // Speed hack: 500 units in 0.1s => 5000 u/s >> MAX_SPEED
    const hack = validator.validate({
      characterId,
      worldId,
      clientTs: t0 + 1100,
      position: {
        x: 100 + MAX_SPEED_UNITS_PER_SEC * 0.1 + 50,
        y: 0,
        z: 0,
      },
    });
    expect(hack.accepted).toBe(false);
    expect(hack.reason).toBe("SPEED_HACK");
    expect(hack.correctedPosition).toEqual({ x: 100, y: 0, z: 0 });
  });

  it("HTTP endpoint mirrors rejection", async () => {
    const positions = new PositionValidator();
    positions.setPose(characterId, {
      worldId,
      clientTs: 1000,
      position: { x: 0, y: 0, z: 0 },
    });
    const app = await buildApp({ positions });
    const res = await app.inject({
      method: "POST",
      url: "/position/validate",
      payload: {
        characterId,
        worldId,
        clientTs: 1100,
        position: { x: 99999, y: 0, z: 0 },
      },
    });
    expect(res.statusCode).toBe(200);
    const body = res.json() as {
      accepted: boolean;
      reason?: string;
      correctedPosition?: { x: number };
    };
    expect(body.accepted).toBe(false);
    expect(body.reason).toBe("TELEPORT_REJECTED");
    expect(body.correctedPosition?.x).toBe(0);
  });
});

describe("drop rolls", () => {
  it("is deterministic for the same encounterId + lootTableId", () => {
    const table = LOOT_TABLES.bandit_melee!;
    const encounterId = randomUUID();
    const seed = hashSeed([encounterId, table.id]);
    const a = rollLootTable(table, mulberry32(seed));
    const b = rollLootTable(table, mulberry32(seed));
    expect(a.map((x) => ({ t: x.templateId, q: x.qty }))).toEqual(
      b.map((x) => ({ t: x.templateId, q: x.qty })),
    );
  });

  it("stays within table quantity bounds", () => {
    const table = LOOT_TABLES.dragon_boss!;
    for (let i = 0; i < 50; i++) {
      const rng = mulberry32(hashSeed([`enc-${i}`, table.id]));
      const granted = rollLootTable(table, rng);
      const maxStacks = (table.guaranteed?.length ?? 0) + table.rolls;
      expect(granted.length).toBeLessThanOrEqual(maxStacks);
      for (const stack of granted) {
        const entry = table.entries.find((e) => e.templateId === stack.templateId);
        const guaranteed = table.guaranteed?.find(
          (g) => g.templateId === stack.templateId,
        );
        if (guaranteed && !entry) {
          expect(stack.qty).toBe(guaranteed.qty);
        } else if (entry) {
          expect(stack.qty).toBeGreaterThanOrEqual(entry.minQty);
          expect(stack.qty).toBeLessThanOrEqual(entry.maxQty * table.rolls);
        }
      }
    }
  });

  it("rejects duplicate encounter rolls and never trusts client loot", async () => {
    const drops = new DropService();
    const inventory = new InventoryStore();
    const app = await buildApp({ drops, inventory });
    const encounterId = randomUUID();

    const first = await app.inject({
      method: "POST",
      url: "/drops/roll",
      payload: {
        characterId,
        worldId,
        encounterId,
        lootTableId: "alchemy_flask",
      },
    });
    expect(first.statusCode).toBe(200);
    const result = first.json() as {
      granted: unknown[];
      inventoryRevision: number;
    };
    expect(result.inventoryRevision).toBeGreaterThanOrEqual(1);
    expect(Array.isArray(result.granted)).toBe(true);

    const replay = await app.inject({
      method: "POST",
      url: "/drops/roll",
      payload: {
        characterId,
        worldId,
        encounterId,
        lootTableId: "alchemy_flask",
      },
    });
    expect(replay.statusCode).toBe(409);
    expect((replay.json() as { code: string }).code).toBe(
      "ENCOUNTER_ALREADY_ROLLED",
    );

    expect(() =>
      drops.roll("missing_table", randomUUID()),
    ).toThrow(ForgeError);
  });
});

describe("health", () => {
  it("GET /health", async () => {
    const app = await buildApp();
    const res = await app.inject({ method: "GET", url: "/health" });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ ok: true, service: "authority" });
  });
});
