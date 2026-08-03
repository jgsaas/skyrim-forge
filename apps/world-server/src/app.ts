import Fastify, {
  type FastifyInstance,
  type FastifyReply,
  type FastifyRequest,
} from "fastify";
import cors from "@fastify/cors";
import {
  HopWorldRequestSchema,
  JoinWorldRequestSchema,
  WorldIdSchema,
} from "@skyrim-forge/protocol";
import { ForgeError, log } from "@skyrim-forge/shared";
import { z } from "zod";
import type { RedisClientType } from "redis";
import { effectiveStatus, WorldStore } from "./store.js";
import { redisMirrorJoin, redisMirrorLeave } from "./redis.js";

const LeaveWorldRequestSchema = z.object({
  characterId: z.string().uuid(),
  worldId: WorldIdSchema.optional(),
});

export interface BuildAppOptions {
  store?: WorldStore;
  redis?: RedisClientType | null;
}

export async function buildApp(
  options: BuildAppOptions = {},
): Promise<FastifyInstance> {
  const store = options.store ?? new WorldStore();
  const redis = options.redis ?? null;

  const app = Fastify({ logger: false });
  await app.register(cors, { origin: true });

  app.setErrorHandler((err, _req, reply) => {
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
        message: "Invalid request body",
        details: err.flatten(),
      });
      return;
    }
    log("error", "unhandled error", { err: String(err) });
    reply.code(500).send({
      code: "INTERNAL",
      message: "Internal server error",
    });
  });

  app.get("/health", async () => ({
    ok: true,
    service: "world-server",
    redis: Boolean(redis?.isOpen),
    worlds: store.listWorlds().length,
  }));

  app.get("/worlds", async () => ({
    worlds: store.listWorlds(),
  }));

  app.post("/worlds/join", async (req: FastifyRequest, reply: FastifyReply) => {
    const body = JoinWorldRequestSchema.parse(req.body);
    const result = store.join(body.worldId, body.characterId);
    if (redis?.isOpen) {
      try {
        await redisMirrorJoin(redis, result.presence);
      } catch (err) {
        log("warn", "redis mirror join failed", { err: String(err) });
      }
    }
    return reply.code(200).send(result);
  });

  app.post("/worlds/hop", async (req: FastifyRequest, reply: FastifyReply) => {
    const body = HopWorldRequestSchema.parse(req.body);
    const result = store.hop(body.fromWorldId, body.toWorldId, body.characterId);
    if (redis?.isOpen) {
      try {
        await redisMirrorLeave(redis, body.characterId, body.fromWorldId);
        await redisMirrorJoin(redis, result.presence);
      } catch (err) {
        log("warn", "redis mirror hop failed", { err: String(err) });
      }
    }
    return reply.code(200).send(result);
  });

  app.post("/worlds/leave", async (req: FastifyRequest, reply: FastifyReply) => {
    const body = LeaveWorldRequestSchema.parse(req.body);
    const result = store.leave(body.characterId, body.worldId);
    if (result.left && result.worldId && redis?.isOpen) {
      try {
        await redisMirrorLeave(redis, body.characterId, result.worldId);
      } catch (err) {
        log("warn", "redis mirror leave failed", { err: String(err) });
      }
    }
    return reply.code(200).send(result);
  });

  app.get(
    "/worlds/:worldId/presence",
    async (req: FastifyRequest<{ Params: { worldId: string } }>, reply) => {
      const worldId = WorldIdSchema.parse(req.params.worldId);
      const world = store.getWorld(worldId);
      const presence = store.samplePresence(worldId);
      return reply.code(200).send({
        worldId,
        playerCount: world.presence.size,
        softCap: world.softCap,
        status: effectiveStatus(world),
        presence,
      });
    },
  );

  // Decorate for tests.
  app.decorate("worldStore", store);

  return app;
}

declare module "fastify" {
  interface FastifyInstance {
    worldStore: WorldStore;
  }
}
