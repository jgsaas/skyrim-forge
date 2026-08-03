import { describe, expect, it } from "vitest";
import { EnvelopeSchema, makeEnvelope } from "./envelope.js";
import { RegisterRequestSchema } from "./accounts.js";
import { WORLDS, BILLING } from "./index.js";

describe("protocol envelope", () => {
  it("builds and validates envelopes", () => {
    const env = makeEnvelope("accounts.register", { email: "a@b.co", password: "password1" });
    expect(EnvelopeSchema.parse(env).type).toBe("accounts.register");
  });

  it("validates register payload", () => {
    const parsed = RegisterRequestSchema.parse({
      email: "player@example.com",
      password: "hunter2!!",
    });
    expect(parsed.email).toContain("@");
  });

  it("exposes world and billing constants", () => {
    expect(WORLDS.count).toBe(20);
    expect(WORLDS.softCap).toBe(1500);
    expect(BILLING.centsPerTick).toBe(1);
    expect(BILLING.tickSeconds).toBe(360);
  });
});
