import {
  WORLDS,
  type CharacterPresence,
  type Vec3,
  type WorldId,
  type WorldInfo,
} from "@skyrim-forge/protocol";
import { ForgeError, nowIso } from "@skyrim-forge/shared";
import { regionForWorldIndex } from "./regions.js";

export type WorldStatus = WorldInfo["status"];

export interface PresenceRecord extends CharacterPresence {
  joinedAt: number;
}

export interface WorldState {
  id: WorldId;
  region: string;
  softCap: number;
  /** Explicit lifecycle override; capacity may still force `full`. */
  baseStatus: WorldStatus;
  presence: Map<string, PresenceRecord>;
}

const DEFAULT_SPAWN: Vec3 = { x: 0, y: 0, z: 0 };

function worldIdAt(index: number): WorldId {
  return `world-${String(index + 1).padStart(2, "0")}` as WorldId;
}

export function createInitialWorlds(count = WORLDS.count): Map<WorldId, WorldState> {
  const worlds = new Map<WorldId, WorldState>();
  for (let i = 0; i < count; i++) {
    const id = worldIdAt(i);
    let baseStatus: WorldStatus = "open";
    // Seed a couple of non-open states so lifecycle is visible in listings.
    if (i === count - 1) baseStatus = "offline";
    else if (i === count - 2) baseStatus = "warming";
    else if (i === count - 3) baseStatus = "draining";

    worlds.set(id, {
      id,
      region: regionForWorldIndex(i),
      softCap: WORLDS.softCap,
      baseStatus,
      presence: new Map(),
    });
  }
  return worlds;
}

export function effectiveStatus(world: WorldState): WorldStatus {
  if (
    world.baseStatus === "offline" ||
    world.baseStatus === "warming" ||
    world.baseStatus === "draining"
  ) {
    return world.baseStatus;
  }
  if (world.presence.size >= world.softCap) return "full";
  return "open";
}

export function toWorldInfo(world: WorldState): WorldInfo {
  return {
    id: world.id,
    region: world.region,
    playerCount: world.presence.size,
    softCap: world.softCap,
    status: effectiveStatus(world),
  };
}

/**
 * In-memory world + presence store.
 * Optionally mirrored to Redis when a client is attached (see redis.ts).
 */
export class WorldStore {
  readonly worlds: Map<WorldId, WorldState>;
  /** characterId → worldId */
  private readonly characterWorld = new Map<string, WorldId>();
  /** characterId → cooldown expiry ms */
  private readonly hopCooldowns = new Map<string, number>();
  private readonly hopCooldownSec: number;

  constructor(
    worlds = createInitialWorlds(),
    hopCooldownSec = WORLDS.hopCooldownSec,
  ) {
    this.worlds = worlds;
    this.hopCooldownSec = hopCooldownSec;
  }

  listWorlds(): WorldInfo[] {
    return [...this.worlds.values()].map(toWorldInfo);
  }

  getWorld(worldId: string): WorldState {
    const world = this.worlds.get(worldId as WorldId);
    if (!world) {
      throw new ForgeError("WORLD_NOT_FOUND", `Unknown world ${worldId}`, 404);
    }
    return world;
  }

  getCharacterWorld(characterId: string): WorldId | undefined {
    return this.characterWorld.get(characterId);
  }

  hopCooldownRemainingSec(characterId: string, now = Date.now()): number {
    const until = this.hopCooldowns.get(characterId);
    if (!until) return 0;
    return Math.max(0, Math.ceil((until - now) / 1000));
  }

  join(
    worldId: string,
    characterId: string,
    position: Vec3 = DEFAULT_SPAWN,
  ): { world: WorldInfo; presence: CharacterPresence } {
    const existing = this.characterWorld.get(characterId);
    if (existing === worldId) {
      const world = this.getWorld(worldId);
      const record = world.presence.get(characterId)!;
      return { world: toWorldInfo(world), presence: toPresence(record) };
    }
    if (existing) {
      throw new ForgeError(
        "ALREADY_IN_WORLD",
        `Character already in ${existing}; use hop to change worlds`,
        409,
        { worldId: existing },
      );
    }

    const world = this.getWorld(worldId);
    const status = effectiveStatus(world);
    if (status === "offline" || status === "warming") {
      throw new ForgeError(
        "WORLD_UNAVAILABLE",
        `World ${worldId} is ${status}`,
        503,
        { status },
      );
    }
    if (status === "draining") {
      throw new ForgeError(
        "WORLD_DRAINING",
        `World ${worldId} is draining and not accepting joins`,
        503,
        { status },
      );
    }
    if (world.presence.size >= world.softCap) {
      throw new ForgeError(
        "WORLD_FULL",
        `World ${worldId} is at soft capacity (${world.softCap})`,
        409,
        { softCap: world.softCap, playerCount: world.presence.size },
      );
    }

    const now = Date.now();
    const record: PresenceRecord = {
      characterId,
      worldId: world.id,
      position,
      updatedAt: nowIso(),
      joinedAt: now,
    };
    world.presence.set(characterId, record);
    this.characterWorld.set(characterId, world.id);
    return { world: toWorldInfo(world), presence: toPresence(record) };
  }

  leave(characterId: string, worldId?: string): { left: boolean; worldId?: WorldId } {
    const current = this.characterWorld.get(characterId);
    if (!current) {
      return { left: false };
    }
    if (worldId && worldId !== current) {
      throw new ForgeError(
        "NOT_IN_WORLD",
        `Character is in ${current}, not ${worldId}`,
        409,
        { worldId: current },
      );
    }
    const world = this.getWorld(current);
    world.presence.delete(characterId);
    this.characterWorld.delete(characterId);
    return { left: true, worldId: current };
  }

  hop(
    fromWorldId: string,
    toWorldId: string,
    characterId: string,
    now = Date.now(),
  ): { world: WorldInfo; presence: CharacterPresence; cooldownSec: number } {
    if (fromWorldId === toWorldId) {
      throw new ForgeError(
        "HOP_SAME_WORLD",
        "fromWorldId and toWorldId must differ",
        400,
      );
    }

    const current = this.characterWorld.get(characterId);
    if (current !== fromWorldId) {
      throw new ForgeError(
        "NOT_IN_WORLD",
        current
          ? `Character is in ${current}, not ${fromWorldId}`
          : `Character is not in ${fromWorldId}`,
        409,
        { worldId: current },
      );
    }

    const remaining = this.hopCooldownRemainingSec(characterId, now);
    if (remaining > 0) {
      throw new ForgeError(
        "HOP_COOLDOWN",
        `Hop cooldown active; retry in ${remaining}s`,
        429,
        { remainingSec: remaining },
      );
    }

    const fromWorld = this.getWorld(fromWorldId);
    const prior = fromWorld.presence.get(characterId);
    const position = prior?.position ?? DEFAULT_SPAWN;

    // Capacity check on destination before mutating leave.
    const toWorld = this.getWorld(toWorldId);
    const toStatus = effectiveStatus(toWorld);
    if (
      toStatus === "offline" ||
      toStatus === "warming" ||
      toStatus === "draining"
    ) {
      throw new ForgeError(
        "WORLD_UNAVAILABLE",
        `World ${toWorldId} is ${toStatus}`,
        503,
        { status: toStatus },
      );
    }
    if (toWorld.presence.size >= toWorld.softCap) {
      throw new ForgeError(
        "WORLD_FULL",
        `World ${toWorldId} is at soft capacity (${toWorld.softCap})`,
        409,
        { softCap: toWorld.softCap, playerCount: toWorld.presence.size },
      );
    }

    fromWorld.presence.delete(characterId);
    this.characterWorld.delete(characterId);

    const joined = this.join(toWorldId, characterId, position);
    this.hopCooldowns.set(characterId, now + this.hopCooldownSec * 1000);

    return {
      ...joined,
      cooldownSec: this.hopCooldownSec,
    };
  }

  samplePresence(worldId: string, limit = 50): CharacterPresence[] {
    const world = this.getWorld(worldId);
    const out: CharacterPresence[] = [];
    for (const record of world.presence.values()) {
      out.push(toPresence(record));
      if (out.length >= limit) break;
    }
    return out;
  }

  /** Test helper: force softCap for capacity tests without filling 1500 slots. */
  setSoftCap(worldId: string, softCap: number): void {
    this.getWorld(worldId).softCap = softCap;
  }

  /** Test helper: clear hop cooldown. */
  clearHopCooldown(characterId: string): void {
    this.hopCooldowns.delete(characterId);
  }

  /** Test helper: set hop cooldown expiry. */
  setHopCooldownUntil(characterId: string, untilMs: number): void {
    this.hopCooldowns.set(characterId, untilMs);
  }
}

function toPresence(record: PresenceRecord): CharacterPresence {
  return {
    characterId: record.characterId,
    worldId: record.worldId,
    position: record.position,
    cellEditorId: record.cellEditorId,
    updatedAt: record.updatedAt,
  };
}
