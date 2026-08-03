import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { BILLING } from "@skyrim-forge/protocol";
import { buildApp } from "./app.js";
import { MemoryStore } from "./store.js";
import { MockPaymentProvider } from "./payment.js";

const EMAIL = "dragonborn@skyrim.local";
const PASSWORD = "fusrohdah1";

describe("accounts service", () => {
  let store: MemoryStore;
  let app: Awaited<ReturnType<typeof buildApp>>;

  beforeEach(async () => {
    store = new MemoryStore();
    app = await buildApp({ store, payment: new MockPaymentProvider() });
  });

  afterEach(async () => {
    await app.close();
    store.clear();
  });

  async function register(
    email = EMAIL,
    password = PASSWORD,
  ): Promise<{
    status: number;
    body: {
      accessToken: string;
      refreshToken: string;
      account: { id: string; creditCents: number; remainingTicks: number };
    };
  }> {
    const res = await app.inject({
      method: "POST",
      url: "/register",
      payload: { email, password },
    });
    return { status: res.statusCode, body: res.json() };
  }

  it("registers and logs in with JWT tokens", async () => {
    const reg = await register();
    expect(reg.status).toBe(201);
    expect(reg.body.accessToken).toBeTruthy();
    expect(reg.body.refreshToken).toBeTruthy();
    expect(reg.body.account.creditCents).toBe(0);
    expect(reg.body.account.remainingTicks).toBe(0);

    const login = await app.inject({
      method: "POST",
      url: "/login",
      payload: { email: EMAIL, password: PASSWORD },
    });
    expect(login.statusCode).toBe(200);
    const loginBody = login.json();
    expect(loginBody.accessToken).toBeTruthy();
    expect(loginBody.account.email).toBe(EMAIL);

    const me = await app.inject({
      method: "GET",
      url: "/me",
      headers: { authorization: `Bearer ${loginBody.accessToken}` },
    });
    expect(me.statusCode).toBe(200);
    expect(me.json().id).toBe(reg.body.account.id);
  });

  it("rejects duplicate email registration", async () => {
    await register();
    const again = await register();
    expect(again.status).toBe(409);
    expect(again.body).toMatchObject({ code: "EMAIL_TAKEN" });
  });

  it("enforces one character per account", async () => {
    const { body } = await register();
    const auth = { authorization: `Bearer ${body.accessToken}` };

    const first = await app.inject({
      method: "POST",
      url: "/character",
      headers: auth,
      payload: { name: "Dovahkiin" },
    });
    expect(first.statusCode).toBe(201);
    expect(first.json().characterId).toBeTruthy();
    expect(first.json().account.characterId).toBe(first.json().characterId);

    const second = await app.inject({
      method: "POST",
      url: "/character",
      headers: auth,
      payload: { name: "Another" },
    });
    expect(second.statusCode).toBe(409);
    expect(second.json().code).toBe("CHARACTER_EXISTS");
  });

  it("tops up via mock payment provider and credits ledger", async () => {
    const { body } = await register();
    const auth = { authorization: `Bearer ${body.accessToken}` };

    const topup = await app.inject({
      method: "POST",
      url: "/billing/topup",
      headers: auth,
      payload: { amountCents: 10, provider: "mock" },
    });
    expect(topup.statusCode).toBe(201);
    const topupBody = topup.json();
    expect(topupBody.account.creditCents).toBe(10);
    expect(topupBody.account.remainingTicks).toBe(10);
    expect(topupBody.providerRef).toMatch(/^mock_/);
    expect(topupBody.ledgerEntry.kind).toBe("topup");
    expect(topupBody.ledgerEntry.deltaCents).toBe(10);

    const ledger = await app.inject({
      method: "GET",
      url: "/billing/ledger",
      headers: auth,
    });
    expect(ledger.statusCode).toBe(200);
    expect(ledger.json().entries).toHaveLength(1);
  });

  it("deducts one tick (1 cent / 360s) on billing tick", async () => {
    expect(BILLING.centsPerTick).toBe(1);
    expect(BILLING.tickSeconds).toBe(360);
    expect(BILLING.usdPerHour).toBe(0.1);

    const { body } = await register();
    const auth = { authorization: `Bearer ${body.accessToken}` };

    await app.inject({
      method: "POST",
      url: "/billing/topup",
      headers: auth,
      payload: { amountCents: 5 },
    });

    const tick = await app.inject({
      method: "POST",
      url: "/billing/tick",
      headers: auth,
    });
    expect(tick.statusCode).toBe(200);
    const tickBody = tick.json();
    expect(tickBody.tick.tickSeconds).toBe(360);
    expect(tickBody.tick.chargedCents).toBe(1);
    expect(tickBody.tick.remainingTicks).toBe(4);
    expect(tickBody.account.creditCents).toBe(4);
    expect(tickBody.account.remainingTicks).toBe(4);

    const ledger = await app.inject({
      method: "GET",
      url: "/billing/ledger",
      headers: auth,
    });
    const kinds = ledger.json().entries.map((e: { kind: string }) => e.kind);
    expect(kinds).toEqual(["tick", "topup"]);
  });

  it("rejects tick when insufficient funds", async () => {
    const { body } = await register();
    const auth = { authorization: `Bearer ${body.accessToken}` };

    const tick = await app.inject({
      method: "POST",
      url: "/billing/tick",
      headers: auth,
    });
    expect(tick.statusCode).toBe(402);
    expect(tick.json().code).toBe("INSUFFICIENT_CREDITS");

    // Top up less than one full hour but still enough for ticks — zero credits still fails
    const me = await app.inject({
      method: "GET",
      url: "/me",
      headers: auth,
    });
    expect(me.json().creditCents).toBe(0);
    expect(me.json().remainingTicks).toBe(0);
  });

  it("health reports billing constants", async () => {
    const res = await app.inject({ method: "GET", url: "/health" });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({
      ok: true,
      service: "accounts",
      billing: {
        usdPerHour: 0.1,
        tickSeconds: 360,
        centsPerTick: 1,
      },
    });
  });
});
