import { describe, expect, it, beforeEach } from "vitest";
import { buildApp } from "./index.js";
import type { SkillStore } from "./store.js";
import type { FastifyInstance } from "fastify";

const CHAR = "22222222-2222-4222-8222-222222222222";
const ITEM = "33333333-3333-4333-8333-333333333333";
const SOUL = "44444444-4444-4444-8444-444444444444";

describe("spell / enchant HTTP hooks", () => {
  let app: FastifyInstance;
  let store: SkillStore;

  beforeEach(async () => {
    const built = await buildApp();
    app = built.app;
    store = built.store;
  });

  it("GET /health", async () => {
    const res = await app.inject({ method: "GET", url: "/health" });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ ok: true, service: "skills" });
  });

  it("POST /skills/spells/cast awards magic school XP", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/skills/spells/cast",
      payload: {
        characterId: CHAR,
        spellEditorId: "Firebolt",
        targetId: "npc-bandit-01",
      },
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.ok).toBe(true);
    expect(body.spell.skillId).toBe("destruction");
    expect(body.effect.stub).toBe(true);
    expect(body.xp.skillId).toBe("destruction");
    expect(body.xp.xpAwarded).toBe(16);

    const skills = store.getOrCreate(CHAR);
    const dest = skills.skills.find((s) => s.skillId === "destruction")!;
    expect(dest.xp).toBe(16);
  });

  it("POST /skills/spells/cast rejects unknown spells", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/skills/spells/cast",
      payload: {
        characterId: CHAR,
        spellEditorId: "NotARealSpell",
      },
    });
    expect(res.statusCode).toBe(404);
    expect(res.json().code).toBe("UNKNOWN_SPELL");
  });

  it("POST /skills/enchant awards Enchanting XP", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/skills/enchant",
      payload: {
        characterId: CHAR,
        itemInstanceId: ITEM,
        enchantmentEditorId: "EnchWeaponFireDamage",
        soulGemInstanceId: SOUL,
      },
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.ok).toBe(true);
    expect(body.applied.stub).toBe(true);
    expect(body.xp.skillId).toBe("enchanting");
    expect(body.xp.xpAwarded).toBe(40);
  });

  it("POST /skills/enchant gates on Enchanting level", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/skills/enchant",
      payload: {
        characterId: CHAR,
        itemInstanceId: ITEM,
        enchantmentEditorId: "EnchArmorFortifyHealth",
        soulGemInstanceId: SOUL,
      },
    });
    expect(res.statusCode).toBe(403);
    expect(res.json().code).toBe("ENCHANT_LEVEL_TOO_LOW");
  });

  it("POST /skills/award-xp updates skill state", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/skills/award-xp",
      payload: {
        characterId: CHAR,
        skillId: "sneak",
        baseXp: 200,
        source: "combat",
      },
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.skillId).toBe("sneak");
    expect(body.xpAwarded).toBe(200);
    expect(body.leveledUp).toBe(true);
    expect(body.levelAfter).toBeGreaterThan(1);
  });

  it("GET /skills/:characterId returns all skills", async () => {
    store.awardXp(CHAR, "alchemy", 10);
    const res = await app.inject({
      method: "GET",
      url: `/skills/${CHAR}`,
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.characterId).toBe(CHAR);
    expect(body.skills).toHaveLength(18);
    expect(body.skills.find((s: { skillId: string }) => s.skillId === "alchemy").xp).toBe(10);
  });
});
