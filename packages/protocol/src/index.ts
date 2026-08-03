export * from "./envelope.js";
export * from "./ids.js";
export * from "./accounts.js";
export * from "./worlds.js";
export * from "./authority.js";
export * from "./social.js";
export * from "./economy.js";
export * from "./skills.js";

/** Service ports (defaults; override via env). */
export const DEFAULT_PORTS = {
  gateway: 8080,
  accounts: 8081,
  worldServer: 8082,
  authority: 8083,
  social: 8084,
  economy: 8085,
  skills: 8086,
} as const;

/** Billing constants shared across accounts + gateway. */
export const BILLING = {
  usdPerHour: 0.1,
  tickSeconds: 360,
  centsPerTick: 1,
} as const;

/** World capacity defaults. */
export const WORLDS = {
  count: 20,
  softCap: 1500,
  hopCooldownSec: 60,
} as const;
