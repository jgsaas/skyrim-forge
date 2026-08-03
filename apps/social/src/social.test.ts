import { randomUUID } from "node:crypto";
import { afterEach, describe, expect, it } from "vitest";
import { buildApp } from "./app.js";
import { BOILERPLATE_PHRASES, SocialStore, VOICE_RANGE_METERS } from "./store.js";

function charId(): string {
  return randomUUID();
}

describe("social service", () => {
  const apps: Awaited<ReturnType<typeof buildApp>>[] = [];

  afterEach(async () => {
    while (apps.length) {
      const app = apps.pop();
      if (app) await app.close();
    }
  });

  async function makeApp(store?: SocialStore) {
    const app = await buildApp({ store: store ?? new SocialStore() });
    apps.push(app);
    return app;
  }

  it("health reports service identity", async () => {
    const app = await makeApp();
    const res = await app.inject({ method: "GET", url: "/health" });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ ok: true, service: "social" });
  });

  it("sends chat and lists recent by channel", async () => {
    const app = await makeApp();
    const from = charId();
    const send = await app.inject({
      method: "POST",
      url: "/chat/send",
      payload: {
        characterId: from,
        channel: "world",
        body: "Hello Tamriel",
      },
    });
    expect(send.statusCode).toBe(200);
    const msg = (send.json() as { message: { body: string; channel: string } })
      .message;
    expect(msg.body).toBe("Hello Tamriel");
    expect(msg.channel).toBe("world");

    const recent = await app.inject({
      method: "GET",
      url: "/chat/recent?channel=world",
    });
    expect(recent.statusCode).toBe(200);
    const messages = (recent.json() as { messages: unknown[] }).messages;
    expect(messages).toHaveLength(1);
  });

  it("resolves controller boilerplate phrases", async () => {
    const app = await makeApp();
    const send = await app.inject({
      method: "POST",
      url: "/chat/send",
      payload: {
        characterId: charId(),
        channel: "local",
        body: "ignored when boilerplate set",
        boilerplateId: "greet",
      },
    });
    expect(send.statusCode).toBe(200);
    expect(
      (send.json() as { message: { body: string; boilerplateId: string } })
        .message,
    ).toMatchObject({
      body: BOILERPLATE_PHRASES.greet,
      boilerplateId: "greet",
    });
  });

  it("requires whisper target and guild membership", async () => {
    const app = await makeApp();
    const whisper = await app.inject({
      method: "POST",
      url: "/chat/send",
      payload: {
        characterId: charId(),
        channel: "whisper",
        body: "psst",
      },
    });
    expect(whisper.statusCode).toBe(400);
    expect(whisper.json()).toMatchObject({ code: "WHISPER_TARGET_REQUIRED" });

    const founder = charId();
    const outsider = charId();
    const created = await app.inject({
      method: "POST",
      url: "/guilds",
      payload: { name: "Companions", founderCharacterId: founder },
    });
    const guildId = (created.json() as { guild: { id: string } }).guild.id;

    const denied = await app.inject({
      method: "POST",
      url: "/chat/send",
      payload: {
        characterId: outsider,
        channel: "guild",
        guildId,
        body: "hello guild",
      },
    });
    expect(denied.statusCode).toBe(403);
    expect(denied.json()).toMatchObject({ code: "NOT_GUILD_MEMBER" });
  });

  it("creates, joins, and fetches guilds", async () => {
    const app = await makeApp();
    const founder = charId();
    const member = charId();
    const created = await app.inject({
      method: "POST",
      url: "/guilds",
      payload: { name: "Thieves Guild", founderCharacterId: founder },
    });
    expect(created.statusCode).toBe(201);
    const guildId = (created.json() as { guild: { id: string } }).guild.id;

    const join = await app.inject({
      method: "POST",
      url: `/guilds/${guildId}/join`,
      payload: { characterId: member },
    });
    expect(join.statusCode).toBe(200);
    expect((join.json() as { guild: { memberCount: number } }).guild.memberCount).toBe(
      2,
    );

    const get = await app.inject({ method: "GET", url: `/guilds/${guildId}` });
    expect(get.statusCode).toBe(200);
    const detail = get.json() as {
      guild: { members: string[]; name: string };
    };
    expect(detail.guild.name).toBe("Thieves Guild");
    expect(detail.guild.members).toContain(member);
  });

  it("runs trade open → offer → ready lock with authority hook", async () => {
    const app = await makeApp();
    const a = charId();
    const b = charId();
    const open = await app.inject({
      method: "POST",
      url: "/trade/open",
      payload: { initiatorId: a, partnerId: b },
    });
    expect(open.statusCode).toBe(201);
    const tradeId = (open.json() as { trade: { tradeId: string } }).trade.tradeId;
    const itemId = randomUUID();

    await app.inject({
      method: "POST",
      url: `/trade/${tradeId}/offer`,
      payload: {
        characterId: a,
        items: [{ instanceId: itemId, templateId: "iron_sword", qty: 1 }],
        copper: 100,
      },
    });
    await app.inject({
      method: "POST",
      url: `/trade/${tradeId}/offer`,
      payload: {
        characterId: b,
        items: [],
        copper: 500,
      },
    });

    const readyA = await app.inject({
      method: "POST",
      url: `/trade/${tradeId}/ready`,
      payload: { characterId: a },
    });
    expect(readyA.statusCode).toBe(200);
    expect((readyA.json() as { trade: { status: string } }).trade.status).toBe(
      "open",
    );

    const readyB = await app.inject({
      method: "POST",
      url: `/trade/${tradeId}/ready`,
      payload: { characterId: b },
    });
    expect(readyB.statusCode).toBe(200);
    const locked = readyB.json() as {
      trade: { status: string };
      authorityHook: { reason: string; note: string };
    };
    expect(locked.trade.status).toBe("locked");
    expect(locked.authorityHook.reason).toBe("trade");
    expect(locked.authorityHook.note).toMatch(/Authority must apply/i);
  });

  it("cancels an open trade", async () => {
    const app = await makeApp();
    const a = charId();
    const b = charId();
    const open = await app.inject({
      method: "POST",
      url: "/trade/open",
      payload: { initiatorId: a, partnerId: b },
    });
    const tradeId = (open.json() as { trade: { tradeId: string } }).trade.tradeId;
    const cancel = await app.inject({
      method: "POST",
      url: `/trade/${tradeId}/cancel`,
      payload: { characterId: a },
    });
    expect(cancel.statusCode).toBe(200);
    expect((cancel.json() as { trade: { status: string } }).trade.status).toBe(
      "cancelled",
    );
  });

  it("creates a voice session stub with range meters", async () => {
    const app = await makeApp();
    const res = await app.inject({
      method: "POST",
      url: "/voice/session",
      payload: {
        characterId: charId(),
        range: "yell",
        discordUserId: "discord-123",
      },
    });
    expect(res.statusCode).toBe(200);
    const body = res.json() as {
      stub: boolean;
      session: { range: string; rangeMeters: number; sessionToken: string };
    };
    expect(body.stub).toBe(true);
    expect(body.session.range).toBe("yell");
    expect(body.session.rangeMeters).toBe(VOICE_RANGE_METERS.yell);
    expect(body.session.sessionToken.startsWith("voice_")).toBe(true);
  });
});
