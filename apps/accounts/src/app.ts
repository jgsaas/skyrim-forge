import Fastify, {
  type FastifyInstance,
  type FastifyReply,
  type FastifyRequest,
} from "fastify";
import cors from "@fastify/cors";
import bcrypt from "bcryptjs";
import { z } from "zod";
import {
  AccountSummarySchema,
  AuthTokensSchema,
  BILLING,
  BillingTickSchema,
  LoginRequestSchema,
  RegisterRequestSchema,
  TopUpRequestSchema,
  type AccountSummary,
} from "@skyrim-forge/protocol";
import { ForgeError, nowIso } from "@skyrim-forge/shared";
import {
  bearerFromHeader,
  issueTokens,
  verifyAccessToken,
} from "./auth.js";
import { MockPaymentProvider, type PaymentProvider } from "./payment.js";
import { MemoryStore, remainingTicks } from "./store.js";

const CreateCharacterRequestSchema = z.object({
  name: z.string().min(1).max(32),
});

const BCRYPT_ROUNDS = 10;

export interface AppDeps {
  store?: MemoryStore;
  payment?: PaymentProvider;
}

function toSummary(account: {
  id: string;
  email: string;
  creditCents: number;
  characterId: string | null;
  createdAt: string;
}): AccountSummary {
  return AccountSummarySchema.parse({
    id: account.id,
    email: account.email,
    creditCents: account.creditCents,
    remainingTicks: remainingTicks(account.creditCents),
    characterId: account.characterId,
    createdAt: account.createdAt,
  });
}

function sendError(reply: FastifyReply, err: unknown): void {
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
  console.error(err);
  reply.code(500).send({
    code: "INTERNAL",
    message: "Internal server error",
  });
}

function accountIdFromAuth(req: FastifyRequest): string {
  const token = bearerFromHeader(req.headers.authorization);
  return verifyAccessToken(token).sub;
}

export async function buildApp(deps: AppDeps = {}): Promise<FastifyInstance> {
  const store = deps.store ?? new MemoryStore();
  const payment = deps.payment ?? new MockPaymentProvider();

  const app = Fastify({ logger: false });
  await app.register(cors, { origin: true });

  app.decorate("store", store);
  app.decorate("payment", payment);

  app.get("/health", async () => ({
    ok: true,
    service: "accounts",
    billing: {
      usdPerHour: BILLING.usdPerHour,
      tickSeconds: BILLING.tickSeconds,
      centsPerTick: BILLING.centsPerTick,
    },
  }));

  app.post("/register", async (req, reply) => {
    try {
      const body = RegisterRequestSchema.parse(req.body);
      const passwordHash = await bcrypt.hash(body.password, BCRYPT_ROUNDS);
      const account = store.createAccount(body.email, passwordHash);
      const tokens = AuthTokensSchema.parse(issueTokens(account.id));
      reply.code(201).send({
        account: toSummary(account),
        ...tokens,
      });
    } catch (err) {
      sendError(reply, err);
    }
  });

  app.post("/login", async (req, reply) => {
    try {
      const body = LoginRequestSchema.parse(req.body);
      const account = store.findByEmail(body.email);
      if (!account) {
        throw new ForgeError("INVALID_CREDENTIALS", "Invalid email or password", 401);
      }
      const ok = await bcrypt.compare(body.password, account.passwordHash);
      if (!ok) {
        throw new ForgeError("INVALID_CREDENTIALS", "Invalid email or password", 401);
      }
      const tokens = AuthTokensSchema.parse(issueTokens(account.id));
      reply.send({
        account: toSummary(account),
        ...tokens,
      });
    } catch (err) {
      sendError(reply, err);
    }
  });

  app.get("/me", async (req, reply) => {
    try {
      const accountId = accountIdFromAuth(req);
      const account = store.requireById(accountId);
      reply.send(toSummary(account));
    } catch (err) {
      sendError(reply, err);
    }
  });

  app.post("/character", async (req, reply) => {
    try {
      const accountId = accountIdFromAuth(req);
      const body = CreateCharacterRequestSchema.parse(req.body);
      const account = store.createCharacter(accountId, body.name);
      reply.code(201).send({
        characterId: account.characterId,
        name: account.characterName,
        account: toSummary(account),
      });
    } catch (err) {
      sendError(reply, err);
    }
  });

  app.post("/billing/topup", async (req, reply) => {
    try {
      const accountId = accountIdFromAuth(req);
      const body = TopUpRequestSchema.parse(req.body ?? {});
      const result = await payment.charge(body.amountCents);
      const entry = store.credit(accountId, result.amountCents, {
        provider: payment.name,
        providerRef: result.providerRef,
      });
      const account = store.requireById(accountId);
      reply.code(201).send({
        account: toSummary(account),
        ledgerEntry: entry,
        providerRef: result.providerRef,
      });
    } catch (err) {
      sendError(reply, err);
    }
  });

  app.post("/billing/tick", async (req, reply) => {
    try {
      const accountId = accountIdFromAuth(req);
      const { account } = store.consumeTick(accountId);
      const tick = BillingTickSchema.parse({
        accountId: account.id,
        tickStartedAt: nowIso(),
        tickSeconds: BILLING.tickSeconds,
        chargedCents: BILLING.centsPerTick,
        remainingTicks: remainingTicks(account.creditCents),
      });
      reply.send({
        tick,
        account: toSummary(account),
      });
    } catch (err) {
      sendError(reply, err);
    }
  });

  app.get("/billing/ledger", async (req, reply) => {
    try {
      const accountId = accountIdFromAuth(req);
      const query = z
        .object({ limit: z.coerce.number().int().positive().max(200).optional() })
        .parse(req.query ?? {});
      const entries = store.recentLedger(accountId, query.limit ?? 50);
      reply.send({ entries });
    } catch (err) {
      sendError(reply, err);
    }
  });

  return app;
}

declare module "fastify" {
  interface FastifyInstance {
    store: MemoryStore;
    payment: PaymentProvider;
  }
}
