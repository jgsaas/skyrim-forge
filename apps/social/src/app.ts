import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import Fastify from "fastify";
import cors from "@fastify/cors";
import {
  ChatChannelSchema,
  CharacterIdSchema,
  GuildIdSchema,
  ItemStackSchema,
  SendChatRequestSchema,
  TradeIdSchema,
  VoiceRangeSchema,
} from "@skyrim-forge/protocol";
import { ForgeError, log } from "@skyrim-forge/shared";
import { z } from "zod";
import { BOILERPLATE_PHRASES, SocialStore } from "./store.js";

const SendChatBodySchema = SendChatRequestSchema.extend({
  characterId: CharacterIdSchema,
  guildId: GuildIdSchema.optional(),
});

const CreateGuildBodySchema = z.object({
  name: z.string().min(2).max(32),
  founderCharacterId: CharacterIdSchema,
});

const JoinGuildBodySchema = z.object({
  characterId: CharacterIdSchema,
});

const OpenTradeBodySchema = z.object({
  initiatorId: CharacterIdSchema,
  partnerId: CharacterIdSchema,
});

const TradeOfferBodySchema = z.object({
  characterId: CharacterIdSchema,
  items: z.array(ItemStackSchema).default([]),
  copper: z.number().int().nonnegative().default(0),
});

const TradeReadyBodySchema = z.object({
  characterId: CharacterIdSchema,
});

const TradeCancelBodySchema = z.object({
  characterId: CharacterIdSchema,
});

const VoiceSessionBodySchema = z.object({
  characterId: CharacterIdSchema,
  range: VoiceRangeSchema,
  discordUserId: z.string().optional(),
});

function handleError(err: unknown, reply: FastifyReply): void {
  if (err instanceof ForgeError) {
    reply.code(err.status).send({
      code: err.code,
      message: err.message,
      details: err.details,
    });
    return;
  }
  if (err instanceof z.ZodError) {
    reply.code(400).send({
      code: "VALIDATION_ERROR",
      message: "Invalid request",
      details: err.flatten(),
    });
    return;
  }
  log("error", "social unhandled error", { err: String(err) });
  reply.code(500).send({
    code: "INTERNAL",
    message: "Internal server error",
  });
}

export interface BuildAppOptions {
  store?: SocialStore;
}

export async function buildApp(
  options: BuildAppOptions = {},
): Promise<FastifyInstance> {
  const store = options.store ?? new SocialStore();
  const app = Fastify({ logger: false });
  await app.register(cors, { origin: true });

  app.setErrorHandler((err, _req, reply) => {
    handleError(err, reply);
  });

  app.get("/health", async () => ({
    ok: true,
    service: "social",
  }));

  app.get("/chat/boilerplate", async () => ({
    phrases: Object.entries(BOILERPLATE_PHRASES).map(([id, body]) => ({
      id,
      body,
    })),
  }));

  app.post("/chat/send", async (req: FastifyRequest, reply: FastifyReply) => {
    const body = SendChatBodySchema.parse(req.body);
    const message = store.sendChat({
      channel: body.channel,
      fromCharacterId: body.characterId,
      body: body.body,
      toCharacterId: body.toCharacterId,
      guildId: body.guildId,
      boilerplateId: body.boilerplateId,
    });
    return reply.code(200).send({ message });
  });

  app.get(
    "/chat/recent",
    async (
      req: FastifyRequest<{
        Querystring: { channel?: string; limit?: string };
      }>,
      reply,
    ) => {
      const channel = req.query.channel
        ? ChatChannelSchema.parse(req.query.channel)
        : undefined;
      const limit = req.query.limit
        ? Number.parseInt(req.query.limit, 10)
        : 50;
      return reply.code(200).send({
        messages: store.recentChat(channel, limit),
      });
    },
  );

  app.post("/guilds", async (req: FastifyRequest, reply: FastifyReply) => {
    const body = CreateGuildBodySchema.parse(req.body);
    const guild = store.createGuild(body.name, body.founderCharacterId);
    return reply.code(201).send({ guild });
  });

  app.post(
    "/guilds/:id/join",
    async (
      req: FastifyRequest<{ Params: { id: string } }>,
      reply: FastifyReply,
    ) => {
      const guildId = GuildIdSchema.parse(req.params.id);
      const body = JoinGuildBodySchema.parse(req.body);
      const guild = store.joinGuild(guildId, body.characterId);
      return reply.code(200).send({ guild });
    },
  );

  app.get(
    "/guilds/:id",
    async (
      req: FastifyRequest<{ Params: { id: string } }>,
      reply: FastifyReply,
    ) => {
      const guildId = GuildIdSchema.parse(req.params.id);
      return reply.code(200).send({ guild: store.getGuild(guildId) });
    },
  );

  app.post("/trade/open", async (req: FastifyRequest, reply: FastifyReply) => {
    const body = OpenTradeBodySchema.parse(req.body);
    const trade = store.openTrade(body.initiatorId, body.partnerId);
    return reply.code(201).send({ trade });
  });

  app.post(
    "/trade/:id/offer",
    async (
      req: FastifyRequest<{ Params: { id: string } }>,
      reply: FastifyReply,
    ) => {
      const tradeId = TradeIdSchema.parse(req.params.id);
      const body = TradeOfferBodySchema.parse(req.body);
      const trade = store.offerTrade(
        tradeId,
        body.characterId,
        body.items,
        body.copper,
      );
      return reply.code(200).send({ trade });
    },
  );

  app.post(
    "/trade/:id/ready",
    async (
      req: FastifyRequest<{ Params: { id: string } }>,
      reply: FastifyReply,
    ) => {
      const tradeId = TradeIdSchema.parse(req.params.id);
      const body = TradeReadyBodySchema.parse(req.body);
      const result = store.readyTrade(tradeId, body.characterId);
      return reply.code(200).send(result);
    },
  );

  app.post(
    "/trade/:id/cancel",
    async (
      req: FastifyRequest<{ Params: { id: string } }>,
      reply: FastifyReply,
    ) => {
      const tradeId = TradeIdSchema.parse(req.params.id);
      const body = TradeCancelBodySchema.parse(req.body);
      const trade = store.cancelTrade(tradeId, body.characterId);
      return reply.code(200).send({ trade });
    },
  );

  app.post("/voice/session", async (req: FastifyRequest, reply: FastifyReply) => {
    const body = VoiceSessionBodySchema.parse(req.body);
    const session = store.openVoiceSession(body);
    return reply.code(200).send({
      session,
      stub: true,
      note: "Discord SDK not wired; rangeMeters is an attenuation contract only.",
    });
  });

  app.decorate("socialStore", store);
  return app;
}

declare module "fastify" {
  interface FastifyInstance {
    socialStore: SocialStore;
  }
}
