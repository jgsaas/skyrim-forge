import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import Fastify from "fastify";
import cors from "@fastify/cors";
import {
  CharacterIdSchema,
  GeCreateListingRequestSchema,
  GeListingSchema,
  ShopBuyRequestSchema,
  ShopSellRequestSchema,
} from "@skyrim-forge/protocol";
import { ForgeError, log } from "@skyrim-forge/shared";
import { z } from "zod";
import { EconomyStore, ITEM_SPECIALIZATION } from "./store.js";

const CancelListingBodySchema = z.object({
  characterId: CharacterIdSchema,
});

/** Sell request needs templateId for catalog pricing without authority lookup. */
const ShopSellBodySchema = ShopSellRequestSchema.extend({
  templateId: z.string().min(1),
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
  log("error", "economy unhandled error", { err: String(err) });
  reply.code(500).send({
    code: "INTERNAL",
    message: "Internal server error",
  });
}

export interface BuildAppOptions {
  store?: EconomyStore;
}

export async function buildApp(
  options: BuildAppOptions = {},
): Promise<FastifyInstance> {
  const store = options.store ?? new EconomyStore();
  const app = Fastify({ logger: false });
  await app.register(cors, { origin: true });

  app.setErrorHandler((err, _req, reply) => {
    handleError(err, reply);
  });

  app.get("/health", async () => ({
    ok: true,
    service: "economy",
    shops: store.listShops().length,
    openListings: store.listGe("open").length + store.listGe("partial").length,
  }));

  app.get("/shops", async (_req, reply) => {
    return reply.code(200).send({
      shops: store.listShops(),
      note: "Shopkeepers are protected NPCs (no damage) — enforced by world/combat, not this service.",
    });
  });

  app.get(
    "/shops/:shopId",
    async (
      req: FastifyRequest<{ Params: { shopId: string } }>,
      reply: FastifyReply,
    ) => {
      const shop = store.getShop(req.params.shopId);
      return reply.code(200).send({ shop });
    },
  );

  app.post("/shops/buy", async (req: FastifyRequest, reply: FastifyReply) => {
    const body = ShopBuyRequestSchema.parse(req.body);
    const result = store.buyFromShop(
      body.shopId,
      body.characterId,
      body.templateId,
      body.qty,
    );
    return reply.code(200).send(result);
  });

  app.post("/shops/sell", async (req: FastifyRequest, reply: FastifyReply) => {
    const body = ShopSellBodySchema.parse(req.body);
    const result = store.sellToShop(
      body.shopId,
      body.characterId,
      body.instanceId,
      body.templateId,
      body.qty,
    );
    return reply.code(200).send(result);
  });

  app.get(
    "/ge/listings",
    async (
      req: FastifyRequest<{ Querystring: { status?: string } }>,
      reply: FastifyReply,
    ) => {
      const status = req.query.status
        ? GeListingSchema.shape.status.parse(req.query.status)
        : undefined;
      return reply.code(200).send({
        listings: store.listGe(status),
        fills: store.getFills(),
      });
    },
  );

  app.post("/ge/listings", async (req: FastifyRequest, reply: FastifyReply) => {
    const CreateBody = GeCreateListingRequestSchema.extend({
      characterId: CharacterIdSchema,
    });
    const body = CreateBody.parse(req.body);
    const result = store.createGeListing(body);
    return reply.code(201).send({
      ...result,
      authorityHook: {
        note: "On fills, authority must transfer items/copper (reason=ge). Sell listings should escrow items on create; buy listings escrow copper.",
        reason: "ge" as const,
        fills: result.fills,
      },
    });
  });

  app.post(
    "/ge/listings/:id/cancel",
    async (
      req: FastifyRequest<{ Params: { id: string } }>,
      reply: FastifyReply,
    ) => {
      const listingId = z.string().uuid().parse(req.params.id);
      const body = CancelListingBodySchema.parse(req.body);
      const listing = store.cancelGeListing(listingId, body.characterId);
      return reply.code(200).send({ listing });
    },
  );

  app.get("/catalog/specializations", async (_req, reply) => {
    return reply.code(200).send({ itemSpecialization: ITEM_SPECIALIZATION });
  });

  app.decorate("economyStore", store);
  return app;
}

declare module "fastify" {
  interface FastifyInstance {
    economyStore: EconomyStore;
  }
}
