import type { FastifyInstance } from "fastify";
import {
  AwardXpRequestSchema,
  SpellCastRequestSchema,
  EnchantRequestSchema,
  CharacterIdSchema,
} from "@skyrim-forge/protocol";
import { ForgeError } from "@skyrim-forge/shared";
import type { SkillStore } from "./store.js";
import { lookupSpell, lookupEnchantment } from "./spells.js";

function sendError(
  reply: { code: (n: number) => { send: (b: unknown) => unknown } },
  err: unknown,
): unknown {
  if (err instanceof ForgeError) {
    return reply.code(err.status).send({
      code: err.code,
      message: err.message,
      details: err.details,
    });
  }
  if (err && typeof err === "object" && "issues" in err) {
    return reply.code(400).send({
      code: "VALIDATION_ERROR",
      message: "Invalid request body",
      details: err,
    });
  }
  return reply.code(500).send({
    code: "INTERNAL",
    message: err instanceof Error ? err.message : "Unknown error",
  });
}

export function registerRoutes(app: FastifyInstance, store: SkillStore): void {
  app.get("/health", async () => ({
    ok: true,
    service: "skills",
  }));

  app.get<{ Params: { characterId: string } }>(
    "/skills/:characterId",
    async (req, reply) => {
      try {
        const characterId = CharacterIdSchema.parse(req.params.characterId);
        return store.getOrCreate(characterId);
      } catch (err) {
        return sendError(reply, err);
      }
    },
  );

  app.post("/skills/award-xp", async (req, reply) => {
    try {
      const body = AwardXpRequestSchema.parse(req.body);
      const result = store.awardXp(body.characterId, body.skillId, body.baseXp);
      return {
        skillId: result.skillId,
        xpAwarded: result.xpAwarded,
        levelBefore: result.levelBefore,
        levelAfter: result.levelAfter,
        leveledUp: result.leveledUp,
        source: body.source,
        contextId: body.contextId,
        skills: result.character,
      };
    } catch (err) {
      return sendError(reply, err);
    }
  });

  app.post("/skills/spells/cast", async (req, reply) => {
    try {
      const body = SpellCastRequestSchema.parse(req.body);
      const spell = lookupSpell(body.spellEditorId);
      if (!spell) {
        throw new ForgeError(
          "UNKNOWN_SPELL",
          `Spell editor id not in server catalog: ${body.spellEditorId}`,
          404,
          { spellEditorId: body.spellEditorId },
        );
      }

      const award = store.awardXp(body.characterId, spell.skillId, spell.baseXp);

      return {
        ok: true,
        spell: {
          editorId: spell.editorId,
          name: spell.name,
          skillId: spell.skillId,
          magickaCost: spell.magickaCost,
        },
        targetId: body.targetId,
        /** Effect resolution is stubbed — client plays VFX after ACK. */
        effect: {
          resolved: false,
          stub: true,
          note: "Damage/heal/summon resolution deferred; XP awarded on validated cast.",
        },
        xp: {
          skillId: award.skillId,
          xpAwarded: award.xpAwarded,
          levelBefore: award.levelBefore,
          levelAfter: award.levelAfter,
          leveledUp: award.leveledUp,
        },
      };
    } catch (err) {
      return sendError(reply, err);
    }
  });

  app.post("/skills/enchant", async (req, reply) => {
    try {
      const body = EnchantRequestSchema.parse(req.body);
      const ench = lookupEnchantment(body.enchantmentEditorId);
      if (!ench) {
        throw new ForgeError(
          "UNKNOWN_ENCHANTMENT",
          `Enchantment editor id not in server catalog: ${body.enchantmentEditorId}`,
          404,
          { enchantmentEditorId: body.enchantmentEditorId },
        );
      }

      const current = store.getOrCreate(body.characterId);
      const enchanting = current.skills.find((s) => s.skillId === "enchanting")!;
      if (enchanting.level < ench.minLevel) {
        throw new ForgeError(
          "ENCHANT_LEVEL_TOO_LOW",
          `Requires Enchanting ${ench.minLevel}, have ${enchanting.level}`,
          403,
          { required: ench.minLevel, actual: enchanting.level },
        );
      }

      const award = store.awardXp(body.characterId, "enchanting", ench.baseXp);

      return {
        ok: true,
        enchantment: {
          editorId: ench.editorId,
          name: ench.name,
        },
        itemInstanceId: body.itemInstanceId,
        soulGemInstanceId: body.soulGemInstanceId,
        /** Item mutation is stubbed — authority/inventory own the real apply. */
        applied: {
          resolved: false,
          stub: true,
          note: "Enchant applied visually on client after ACK; inventory mutation owned by authority.",
        },
        xp: {
          skillId: award.skillId,
          xpAwarded: award.xpAwarded,
          levelBefore: award.levelBefore,
          levelAfter: award.levelAfter,
          leveledUp: award.leveledUp,
        },
      };
    } catch (err) {
      return sendError(reply, err);
    }
  });
}
