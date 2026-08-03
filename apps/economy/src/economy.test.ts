import { randomUUID } from "node:crypto";
import { afterEach, describe, expect, it } from "vitest";
import { buildApp } from "./app.js";
import {
  EconomyStore,
  ITEM_BASE_PRICE_COPPER,
  priceFromBps,
  shopAcceptsItem,
} from "./store.js";

function charId(): string {
  return randomUUID();
}

describe("economy shop rates", () => {
  it("prices from basis points without float copper", () => {
    expect(priceFromBps(10_000, 3000)).toBe(3000);
    expect(priceFromBps(4500, 12_000)).toBe(5400);
    expect(priceFromBps(1, 1)).toBe(1);
  });

  it("general shop accepts all; specialists reject out-of-spec", () => {
    expect(shopAcceptsItem("general", "iron_sword")).toBe(true);
    expect(shopAcceptsItem("weapons", "iron_sword")).toBe(true);
    expect(shopAcceptsItem("weapons", "bread")).toBe(false);
    expect(shopAcceptsItem("food", "bread")).toBe(true);
  });

  it("general store buys at reduced rate vs weapons specialist", () => {
    const store = new EconomyStore();
    const general = store.sellToShop(
      "whiterun-general",
      charId(),
      randomUUID(),
      "iron_sword",
      1,
    );
    const weapons = store.sellToShop(
      "whiterun-weapons",
      charId(),
      randomUUID(),
      "iron_sword",
      1,
    );
    const base = ITEM_BASE_PRICE_COPPER.iron_sword!;
    expect(general.unitPriceCopper).toBe(priceFromBps(base, 3000));
    expect(weapons.unitPriceCopper).toBe(priceFromBps(base, 5500));
    expect(general.unitPriceCopper).toBeLessThan(weapons.unitPriceCopper);
  });
});

describe("economy HTTP + GE matching", () => {
  const apps: Awaited<ReturnType<typeof buildApp>>[] = [];

  afterEach(async () => {
    while (apps.length) {
      const app = apps.pop();
      if (app) await app.close();
    }
  });

  async function makeApp(store?: EconomyStore) {
    const app = await buildApp({ store: store ?? new EconomyStore() });
    apps.push(app);
    return app;
  }

  it("health and shop list", async () => {
    const app = await makeApp();
    const health = await app.inject({ method: "GET", url: "/health" });
    expect(health.statusCode).toBe(200);
    expect(health.json()).toMatchObject({ ok: true, service: "economy" });

    const shops = await app.inject({ method: "GET", url: "/shops" });
    expect(shops.statusCode).toBe(200);
    const body = shops.json() as {
      shops: Array<{ specialization: string }>;
      note: string;
    };
    expect(body.shops.length).toBeGreaterThanOrEqual(7);
    expect(body.note).toMatch(/protected/i);
    const specs = new Set(body.shops.map((s) => s.specialization));
    for (const s of [
      "general",
      "weapons",
      "armor",
      "alchemy",
      "enchanting",
      "food",
      "magic",
    ]) {
      expect(specs.has(s)).toBe(true);
    }
  });

  it("buys and sells with authority hooks", async () => {
    const app = await makeApp();
    const characterId = charId();
    const buy = await app.inject({
      method: "POST",
      url: "/shops/buy",
      payload: {
        shopId: "whiterun-weapons",
        characterId,
        templateId: "iron_sword",
        qty: 1,
      },
    });
    expect(buy.statusCode).toBe(200);
    const bought = buy.json() as {
      totalCopper: number;
      authorityHook: { reason: string };
    };
    expect(bought.totalCopper).toBeGreaterThan(0);
    expect(bought.authorityHook.reason).toBe("shop");

    const sell = await app.inject({
      method: "POST",
      url: "/shops/sell",
      payload: {
        shopId: "whiterun-general",
        characterId,
        instanceId: randomUUID(),
        templateId: "bread",
        qty: 2,
      },
    });
    expect(sell.statusCode).toBe(200);
    expect((sell.json() as { authorityHook: { reason: string } }).authorityHook.reason).toBe(
      "shop",
    );
  });

  it("rejects specialist shop buying wrong category", async () => {
    const app = await makeApp();
    const res = await app.inject({
      method: "POST",
      url: "/shops/sell",
      payload: {
        shopId: "whiterun-weapons",
        characterId: charId(),
        instanceId: randomUUID(),
        templateId: "bread",
        qty: 1,
      },
    });
    expect(res.statusCode).toBe(400);
    expect(res.json()).toMatchObject({ code: "SHOP_SPECIALIZATION" });
  });

  it("matches buy and sell GE listings at resting price", async () => {
    const app = await makeApp();
    const seller = charId();
    const buyer = charId();

    const sell = await app.inject({
      method: "POST",
      url: "/ge/listings",
      payload: {
        characterId: seller,
        side: "sell",
        templateId: "iron_sword",
        qty: 2,
        priceCopperEach: 5000,
        instanceId: randomUUID(),
      },
    });
    expect(sell.statusCode).toBe(201);
    expect((sell.json() as { fills: unknown[] }).fills).toHaveLength(0);

    const buy = await app.inject({
      method: "POST",
      url: "/ge/listings",
      payload: {
        characterId: buyer,
        side: "buy",
        templateId: "iron_sword",
        qty: 1,
        priceCopperEach: 6000,
      },
    });
    expect(buy.statusCode).toBe(201);
    const buyBody = buy.json() as {
      listing: { status: string; qty: number };
      fills: Array<{
        qty: number;
        priceCopperEach: number;
        buyerCharacterId: string;
        sellerCharacterId: string;
      }>;
    };
    expect(buyBody.fills).toHaveLength(1);
    expect(buyBody.fills[0]).toMatchObject({
      qty: 1,
      priceCopperEach: 5000,
      buyerCharacterId: buyer,
      sellerCharacterId: seller,
    });
    expect(buyBody.listing.status).toBe("filled");
    expect(buyBody.listing.qty).toBe(0);

    const listings = await app.inject({ method: "GET", url: "/ge/listings" });
    const all = (
      listings.json() as {
        listings: Array<{ side: string; status: string; qty: number }>;
      }
    ).listings;
    const sellLeft = all.find((l) => l.side === "sell");
    expect(sellLeft?.status).toBe("partial");
    expect(sellLeft?.qty).toBe(1);
  });

  it("cancels an open GE listing", async () => {
    const app = await makeApp();
    const characterId = charId();
    const created = await app.inject({
      method: "POST",
      url: "/ge/listings",
      payload: {
        characterId,
        side: "buy",
        templateId: "bread",
        qty: 10,
        priceCopperEach: 40,
      },
    });
    const id = (created.json() as { listing: { id: string } }).listing.id;
    const cancel = await app.inject({
      method: "POST",
      url: `/ge/listings/${id}/cancel`,
      payload: { characterId },
    });
    expect(cancel.statusCode).toBe(200);
    expect((cancel.json() as { listing: { status: string } }).listing.status).toBe(
      "cancelled",
    );
  });
});
