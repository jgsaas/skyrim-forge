import { createClient, type RedisClientType } from "redis";
import { log } from "@skyrim-forge/shared";
import type { CharacterPresence } from "@skyrim-forge/protocol";

const PRESENCE_KEY = (worldId: string) => `sf:world:${worldId}:presence`;
const CHAR_WORLD_KEY = (characterId: string) => `sf:char:${characterId}:world`;

/**
 * Optional Redis mirror for presence. Failures are logged; in-memory remains source of truth in v0.
 */
export async function tryConnectRedis(
  url: string | undefined,
): Promise<RedisClientType | null> {
  if (!url) return null;
  const client = createClient({ url }) as RedisClientType;
  client.on("error", (err) => {
    log("warn", "redis client error", { err: String(err) });
  });
  try {
    await client.connect();
    await client.ping();
    log("info", "redis connected", { url: redactUrl(url) });
    return client;
  } catch (err) {
    log("warn", "redis unavailable; continuing with in-memory store", {
      err: String(err),
    });
    try {
      await client.quit();
    } catch {
      /* ignore */
    }
    return null;
  }
}

export async function redisMirrorJoin(
  client: RedisClientType,
  presence: CharacterPresence,
): Promise<void> {
  const multi = client.multi();
  multi.hSet(PRESENCE_KEY(presence.worldId), presence.characterId, JSON.stringify(presence));
  multi.set(CHAR_WORLD_KEY(presence.characterId), presence.worldId);
  await multi.exec();
}

export async function redisMirrorLeave(
  client: RedisClientType,
  characterId: string,
  worldId: string,
): Promise<void> {
  const multi = client.multi();
  multi.hDel(PRESENCE_KEY(worldId), characterId);
  multi.del(CHAR_WORLD_KEY(characterId));
  await multi.exec();
}

function redactUrl(url: string): string {
  try {
    const u = new URL(url);
    if (u.password) u.password = "***";
    return u.toString();
  } catch {
    return "[invalid-url]";
  }
}
