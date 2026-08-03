import { z } from "zod";

export class ForgeError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status = 400,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = "ForgeError";
  }
}

export function envString(name: string, fallback?: string): string {
  const v = process.env[name] ?? fallback;
  if (v === undefined) {
    throw new ForgeError("ENV_MISSING", `Missing env ${name}`, 500);
  }
  return v;
}

export function envInt(name: string, fallback: number): number {
  const raw = process.env[name];
  if (raw === undefined) return fallback;
  const n = Number.parseInt(raw, 10);
  if (Number.isNaN(n)) {
    throw new ForgeError("ENV_INVALID", `Env ${name} is not an int`, 500);
  }
  return n;
}

export const ServiceConfigSchema = z.object({
  name: z.string(),
  port: z.number().int().positive(),
  databaseUrl: z.string().optional(),
  redisUrl: z.string().optional(),
});

export type ServiceConfig = z.infer<typeof ServiceConfigSchema>;

export function loadServiceConfig(
  name: string,
  defaultPort: number,
): ServiceConfig {
  return ServiceConfigSchema.parse({
    name,
    port: envInt("PORT", defaultPort),
    databaseUrl: process.env.DATABASE_URL,
    redisUrl: process.env.REDIS_URL,
  });
}

export function log(
  level: "debug" | "info" | "warn" | "error",
  msg: string,
  meta?: Record<string, unknown>,
): void {
  const line = JSON.stringify({
    level,
    msg,
    ts: new Date().toISOString(),
    ...meta,
  });
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
}

export function nowIso(): string {
  return new Date().toISOString();
}
