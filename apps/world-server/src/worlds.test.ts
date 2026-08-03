import { randomUUID } from "node:crypto";
import { afterEach, describe, expect, it } from "vitest";
import { WORLDS } from "@skyrim-forge/protocol";
import { buildApp } from "./app.js";
import { WorldStore } from "./store.js";

function charId(): string {
  return randomUUID();
}

describe("world-server join / hop / capacity", () => {
  const apps: Awaited<ReturnType<typeof buildApp>>[] = [];

  afterEach(async () => {
    while (apps.length) {
      const app = apps.pop();
      if (app) await app.close();
    }
  });

  async function makeApp(store?: WorldStore) {
    const app = await buildApp({ store: store ?? new WorldStore() });
    apps.push(app);
    return app;
  }

  it("lists ~20 worlds with region, softCap, and status", async () => {
    const app = await makeApp();
    const res = await app.inject({ method: "GET", url: "/worlds" });
    expect(res.statusCode).toBe(200);
    const body = res.json() as {
      worlds: Array<{
        id: string;
        region: string;
        softCap: number;
        status: string;
        playerCount: number;
      }>;
    };
    expect(body.worlds).toHaveLength(WORLDS.count);
    expect(body.worlds[0]?.id).toBe("world-01");
    expect(body.worlds[19]?.id).toBe("world-20");
    for (const w of body.worlds) {
      expect(w.softCap).toBe(WORLDS.softCap);
      expect(w.region.length).toBeGreaterThan(0);
      expect(["warming", "open", "full", "draining", "offline"]).toContain(
        w.status,
      );
    }
  });

  it("joins an open world and tracks presence", async () => {
    const app = await makeApp();
    const characterId = charId();
    const join = await app.inject({
      method: "POST",
      url: "/worlds/join",
      payload: { worldId: "world-01", characterId },
    });
    expect(join.statusCode).toBe(200);
    const joined = join.json() as {
      world: { playerCount: number; id: string };
      presence: { characterId: string; worldId: string };
    };
    expect(joined.world.id).toBe("world-01");
    expect(joined.world.playerCount).toBe(1);
    expect(joined.presence.characterId).toBe(characterId);

    const presence = await app.inject({
      method: "GET",
      url: "/worlds/world-01/presence",
    });
    expect(presence.statusCode).toBe(200);
    const sample = presence.json() as {
      playerCount: number;
      presence: Array<{ characterId: string }>;
    };
    expect(sample.playerCount).toBe(1);
    expect(sample.presence.some((p) => p.characterId === characterId)).toBe(
      true,
    );
  });

  it("rejects join when world is at soft capacity", async () => {
    const store = new WorldStore();
    store.setSoftCap("world-01", 1);
    const app = await makeApp(store);

    const first = await app.inject({
      method: "POST",
      url: "/worlds/join",
      payload: { worldId: "world-01", characterId: charId() },
    });
    expect(first.statusCode).toBe(200);

    const list = await app.inject({ method: "GET", url: "/worlds" });
    const worlds = (list.json() as { worlds: Array<{ id: string; status: string }> })
      .worlds;
    expect(worlds.find((w) => w.id === "world-01")?.status).toBe("full");

    const second = await app.inject({
      method: "POST",
      url: "/worlds/join",
      payload: { worldId: "world-01", characterId: charId() },
    });
    expect(second.statusCode).toBe(409);
    expect(second.json()).toMatchObject({ code: "WORLD_FULL" });
  });

  it("hops between worlds and enforces cooldown", async () => {
    const store = new WorldStore();
    const app = await makeApp(store);
    const characterId = charId();

    await app.inject({
      method: "POST",
      url: "/worlds/join",
      payload: { worldId: "world-01", characterId },
    });

    const hop = await app.inject({
      method: "POST",
      url: "/worlds/hop",
      payload: {
        fromWorldId: "world-01",
        toWorldId: "world-02",
        characterId,
      },
    });
    expect(hop.statusCode).toBe(200);
    const hopped = hop.json() as {
      world: { id: string; playerCount: number };
      cooldownSec: number;
    };
    expect(hopped.world.id).toBe("world-02");
    expect(hopped.cooldownSec).toBe(WORLDS.hopCooldownSec);

    const blocked = await app.inject({
      method: "POST",
      url: "/worlds/hop",
      payload: {
        fromWorldId: "world-02",
        toWorldId: "world-03",
        characterId,
      },
    });
    expect(blocked.statusCode).toBe(429);
    expect(blocked.json()).toMatchObject({ code: "HOP_COOLDOWN" });

    store.clearHopCooldown(characterId);
    const again = await app.inject({
      method: "POST",
      url: "/worlds/hop",
      payload: {
        fromWorldId: "world-02",
        toWorldId: "world-03",
        characterId,
      },
    });
    expect(again.statusCode).toBe(200);
    expect((again.json() as { world: { id: string } }).world.id).toBe(
      "world-03",
    );
  });

  it("rejects hop into a full world without leaving the source", async () => {
    const store = new WorldStore();
    store.setSoftCap("world-02", 1);
    const app = await makeApp(store);
    const filler = charId();
    const traveler = charId();

    await app.inject({
      method: "POST",
      url: "/worlds/join",
      payload: { worldId: "world-02", characterId: filler },
    });
    await app.inject({
      method: "POST",
      url: "/worlds/join",
      payload: { worldId: "world-01", characterId: traveler },
    });

    const hop = await app.inject({
      method: "POST",
      url: "/worlds/hop",
      payload: {
        fromWorldId: "world-01",
        toWorldId: "world-02",
        characterId: traveler,
      },
    });
    expect(hop.statusCode).toBe(409);
    expect(hop.json()).toMatchObject({ code: "WORLD_FULL" });

    const presence = await app.inject({
      method: "GET",
      url: "/worlds/world-01/presence",
    });
    const sample = presence.json() as {
      presence: Array<{ characterId: string }>;
    };
    expect(sample.presence.some((p) => p.characterId === traveler)).toBe(true);
  });

  it("leaves a world and clears presence", async () => {
    const app = await makeApp();
    const characterId = charId();
    await app.inject({
      method: "POST",
      url: "/worlds/join",
      payload: { worldId: "world-01", characterId },
    });

    const leave = await app.inject({
      method: "POST",
      url: "/worlds/leave",
      payload: { characterId, worldId: "world-01" },
    });
    expect(leave.statusCode).toBe(200);
    expect(leave.json()).toMatchObject({ left: true, worldId: "world-01" });

    const presence = await app.inject({
      method: "GET",
      url: "/worlds/world-01/presence",
    });
    expect((presence.json() as { playerCount: number }).playerCount).toBe(0);
  });

  it("health reports service identity", async () => {
    const app = await makeApp();
    const res = await app.inject({ method: "GET", url: "/health" });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({
      ok: true,
      service: "world-server",
      worlds: WORLDS.count,
    });
  });
});
