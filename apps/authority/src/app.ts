import Fastify, { type FastifyInstance } from "fastify";
import cors from "@fastify/cors";
import { z } from "zod";
import {
  DropRollRequestSchema,
  InventoryMutationRequestSchema,
  PositionUpdateRequestSchema,
  CharacterIdSchema,
} from "@skyrim-forge/protocol";
import { ForgeError } from "@skyrim-forge/shared";
import { InventoryStore } from "./inventory.js";
import { PositionValidator } from "./position.js";
import { DropService } from "./drops.js";

const SeedBodySchema = z.object({
  characterId: CharacterIdSchema,
  copper: z.number().int().nonnegative().optional(),
  items: z
    .array(
      z.object({
        templateId: z.string().min(1),
        qty: z.number().int().positive(),
        meta: z.record(z.unknown()).optional(),
        instanceId: z.string().uuid().optional(),
      }),
    )
    .optional(),
  revision: z.number().int().nonnegative().optional(),
});

export type AuthorityDeps = {
  inventory?: InventoryStore;
  positions?: PositionValidator;
  drops?: DropService;
};

export type AuthorityApp = FastifyInstance & {
  inventory: InventoryStore;
  positions: PositionValidator;
  drops: DropService;
};

export async function buildApp(deps: AuthorityDeps = {}): Promise<AuthorityApp> {
  const inventory = deps.inventory ?? new InventoryStore();
  const positions = deps.positions ?? new PositionValidator();
  const drops = deps.drops ?? new DropService();

  const app = Fastify({ logger: false });
  await app.register(cors, { origin: true });

  app.setErrorHandler((err, _req, reply) => {
    if (err instanceof ForgeError) {
      return reply.code(err.status).send({
        code: err.code,
        message: err.message,
        details: err.details,
      });
    }
    if (err instanceof z.ZodError) {
      return reply.code(400).send({
        code: "VALIDATION_ERROR",
        message: "invalid request body",
        details: err.flatten(),
      });
    }
    const statusCode =
      typeof err === "object" &&
      err &&
      "statusCode" in err &&
      typeof (err as { statusCode: unknown }).statusCode === "number"
        ? (err as { statusCode: number }).statusCode
        : 500;
    return reply.code(statusCode).send({
      code: "INTERNAL",
      message: err instanceof Error ? err.message : "unknown error",
    });
  });

  app.get("/health", async () => ({
    ok: true,
    service: "authority",
  }));

  app.get(
    "/inventory/:characterId",
    async (req: { params: { characterId: string } }) => {
      const characterId = CharacterIdSchema.parse(req.params.characterId);
      return inventory.get(characterId);
    },
  );

  app.post("/inventory/mutate", async (req) => {
    const body = InventoryMutationRequestSchema.parse(req.body);
    return inventory.mutate(body);
  });

  app.post("/inventory/seed", async (req) => {
    const body = SeedBodySchema.parse(req.body);
    return inventory.seed(body);
  });

  app.post("/position/validate", async (req) => {
    const body = PositionUpdateRequestSchema.parse(req.body);
    return positions.validate(body);
  });

  app.post("/drops/roll", async (req) => {
    const body = DropRollRequestSchema.parse(req.body);
    const rolled = drops.roll(body.lootTableId, body.encounterId);
    const { snapshot, granted } = inventory.grantItems(
      body.characterId,
      rolled.map((g) => ({
        templateId: g.templateId,
        qty: g.qty,
        meta: g.meta,
      })),
    );
    return {
      granted,
      inventoryRevision: snapshot.revision,
    };
  });

  const typed = app as AuthorityApp;
  typed.inventory = inventory;
  typed.positions = positions;
  typed.drops = drops;
  return typed;
}
