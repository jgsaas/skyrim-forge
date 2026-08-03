import { randomUUID } from "node:crypto";
import type {
  ChatChannel,
  ChatMessage,
  GuildSummary,
  ItemStack,
  TradeOffer,
  VoiceRange,
} from "@skyrim-forge/protocol";
import { ForgeError, nowIso } from "@skyrim-forge/shared";

/** Controller-friendly chat phrases (dropdown ids → body). */
export const BOILERPLATE_PHRASES: Record<string, string> = {
  greet: "Hail, traveler.",
  thanks: "Thank you.",
  help: "I need assistance.",
  trade: "Interested in a trade?",
  follow: "Follow me.",
  wait: "Please wait.",
  goodbye: "Safe travels.",
};

export interface GuildRecord {
  id: string;
  name: string;
  founderId: string;
  members: Set<string>;
  createdAt: string;
}

export interface VoiceSession {
  characterId: string;
  discordUserId?: string;
  range: VoiceRange;
  sessionToken: string;
  /** Stub attenuation hint in meters for Discord client binding. */
  rangeMeters: number;
  createdAt: string;
}

export const VOICE_RANGE_METERS: Record<VoiceRange, number> = {
  whisper: 3,
  local: 20,
  yell: 60,
};

const RECENT_LIMIT = 100;

export class SocialStore {
  private messages: ChatMessage[] = [];
  private guilds = new Map<string, GuildRecord>();
  private trades = new Map<string, TradeOffer>();
  private voiceSessions = new Map<string, VoiceSession>();

  sendChat(input: {
    channel: ChatChannel;
    fromCharacterId: string;
    body?: string;
    toCharacterId?: string;
    guildId?: string;
    boilerplateId?: string;
  }): ChatMessage {
    let body = input.body?.trim() ?? "";
    if (input.boilerplateId) {
      const phrase = BOILERPLATE_PHRASES[input.boilerplateId];
      if (!phrase) {
        throw new ForgeError(
          "UNKNOWN_BOILERPLATE",
          `Unknown boilerplateId: ${input.boilerplateId}`,
          400,
        );
      }
      body = phrase;
    }
    if (!body) {
      throw new ForgeError(
        "EMPTY_CHAT",
        "Chat body or boilerplateId is required",
        400,
      );
    }
    if (body.length > 500) {
      throw new ForgeError("CHAT_TOO_LONG", "Chat body max 500 chars", 400);
    }

    if (input.channel === "whisper" && !input.toCharacterId) {
      throw new ForgeError(
        "WHISPER_TARGET_REQUIRED",
        "whisper requires toCharacterId",
        400,
      );
    }
    if (input.channel === "guild") {
      if (!input.guildId) {
        throw new ForgeError(
          "GUILD_REQUIRED",
          "guild channel requires guildId",
          400,
        );
      }
      const guild = this.guilds.get(input.guildId);
      if (!guild) {
        throw new ForgeError("GUILD_NOT_FOUND", "Guild not found", 404);
      }
      if (!guild.members.has(input.fromCharacterId)) {
        throw new ForgeError(
          "NOT_GUILD_MEMBER",
          "Sender is not a guild member",
          403,
        );
      }
    }

    const msg: ChatMessage = {
      id: randomUUID(),
      channel: input.channel,
      fromCharacterId: input.fromCharacterId,
      toCharacterId: input.toCharacterId,
      guildId: input.guildId,
      body,
      boilerplateId: input.boilerplateId,
      createdAt: nowIso(),
    };
    this.messages.push(msg);
    if (this.messages.length > RECENT_LIMIT * 10) {
      this.messages = this.messages.slice(-RECENT_LIMIT * 5);
    }
    return msg;
  }

  recentChat(channel?: ChatChannel, limit = 50): ChatMessage[] {
    const capped = Math.min(Math.max(limit, 1), RECENT_LIMIT);
    const filtered = channel
      ? this.messages.filter((m) => m.channel === channel)
      : this.messages;
    return filtered.slice(-capped);
  }

  createGuild(name: string, founderId: string): GuildSummary {
    const trimmed = name.trim();
    if (trimmed.length < 2 || trimmed.length > 32) {
      throw new ForgeError(
        "INVALID_GUILD_NAME",
        "Guild name must be 2–32 characters",
        400,
      );
    }
    for (const g of this.guilds.values()) {
      if (g.name.toLowerCase() === trimmed.toLowerCase()) {
        throw new ForgeError(
          "GUILD_NAME_TAKEN",
          "Guild name already exists",
          409,
        );
      }
    }
    const id = randomUUID();
    const record: GuildRecord = {
      id,
      name: trimmed,
      founderId,
      members: new Set([founderId]),
      createdAt: nowIso(),
    };
    this.guilds.set(id, record);
    return this.toSummary(record);
  }

  joinGuild(guildId: string, characterId: string): GuildSummary {
    const guild = this.guilds.get(guildId);
    if (!guild) {
      throw new ForgeError("GUILD_NOT_FOUND", "Guild not found", 404);
    }
    guild.members.add(characterId);
    return this.toSummary(guild);
  }

  getGuild(guildId: string): GuildSummary & {
    founderId: string;
    members: string[];
    createdAt: string;
  } {
    const guild = this.guilds.get(guildId);
    if (!guild) {
      throw new ForgeError("GUILD_NOT_FOUND", "Guild not found", 404);
    }
    return {
      ...this.toSummary(guild),
      founderId: guild.founderId,
      members: [...guild.members],
      createdAt: guild.createdAt,
    };
  }

  private toSummary(g: GuildRecord): GuildSummary {
    return {
      id: g.id,
      name: g.name,
      memberCount: g.members.size,
    };
  }

  openTrade(initiatorId: string, partnerId: string): TradeOffer {
    if (initiatorId === partnerId) {
      throw new ForgeError(
        "INVALID_TRADE",
        "Cannot trade with yourself",
        400,
      );
    }
    const trade: TradeOffer = {
      tradeId: randomUUID(),
      initiatorId,
      partnerId,
      initiatorItems: [],
      partnerItems: [],
      initiatorCopper: 0,
      partnerCopper: 0,
      initiatorReady: false,
      partnerReady: false,
      status: "open",
    };
    this.trades.set(trade.tradeId, trade);
    return structuredClone(trade);
  }

  offerTrade(
    tradeId: string,
    characterId: string,
    items: ItemStack[],
    copper: number,
  ): TradeOffer {
    const trade = this.requireOpenTrade(tradeId);
    const side = this.sideOf(trade, characterId);
    if (copper < 0) {
      throw new ForgeError("INVALID_COPPER", "Copper must be non-negative", 400);
    }
    if (side === "initiator") {
      trade.initiatorItems = items;
      trade.initiatorCopper = copper;
      trade.initiatorReady = false;
      trade.partnerReady = false;
    } else {
      trade.partnerItems = items;
      trade.partnerCopper = copper;
      trade.initiatorReady = false;
      trade.partnerReady = false;
    }
    trade.status = "open";
    return structuredClone(trade);
  }

  readyTrade(tradeId: string, characterId: string): {
    trade: TradeOffer;
    authorityHook?: {
      note: string;
      reason: "trade";
      inventoryMutations: Array<{
        characterId: string;
        ops: Array<
          | { op: "remove"; instanceId: string; qty: number }
          | { op: "add"; templateId: string; qty: number; meta?: Record<string, unknown> }
          | { op: "move_copper"; delta: number }
        >;
      }>;
    };
  } {
    const trade = this.requireOpenTrade(tradeId);
    const side = this.sideOf(trade, characterId);
    if (side === "initiator") trade.initiatorReady = true;
    else trade.partnerReady = true;

    if (trade.initiatorReady && trade.partnerReady) {
      trade.status = "locked";
      return {
        trade: structuredClone(trade),
        authorityHook: this.buildTradeAuthorityHook(trade),
      };
    }
    return { trade: structuredClone(trade) };
  }

  cancelTrade(tradeId: string, characterId: string): TradeOffer {
    const trade = this.trades.get(tradeId);
    if (!trade) {
      throw new ForgeError("TRADE_NOT_FOUND", "Trade not found", 404);
    }
    if (trade.status === "cancelled" || trade.status === "completed") {
      throw new ForgeError(
        "TRADE_CLOSED",
        `Trade already ${trade.status}`,
        409,
      );
    }
    this.sideOf(trade, characterId);
    trade.status = "cancelled";
    trade.initiatorReady = false;
    trade.partnerReady = false;
    return structuredClone(trade);
  }

  getTrade(tradeId: string): TradeOffer {
    const trade = this.trades.get(tradeId);
    if (!trade) {
      throw new ForgeError("TRADE_NOT_FOUND", "Trade not found", 404);
    }
    return structuredClone(trade);
  }

  openVoiceSession(input: {
    characterId: string;
    range: VoiceRange;
    discordUserId?: string;
  }): VoiceSession {
    const session: VoiceSession = {
      characterId: input.characterId,
      discordUserId: input.discordUserId,
      range: input.range,
      sessionToken: `voice_${randomUUID().replace(/-/g, "")}`,
      rangeMeters: VOICE_RANGE_METERS[input.range],
      createdAt: nowIso(),
    };
    this.voiceSessions.set(input.characterId, session);
    return { ...session };
  }

  private requireOpenTrade(tradeId: string): TradeOffer {
    const trade = this.trades.get(tradeId);
    if (!trade) {
      throw new ForgeError("TRADE_NOT_FOUND", "Trade not found", 404);
    }
    if (trade.status !== "open" && trade.status !== "locked") {
      throw new ForgeError(
        "TRADE_CLOSED",
        `Trade is ${trade.status}`,
        409,
      );
    }
    if (trade.status === "locked") {
      throw new ForgeError(
        "TRADE_LOCKED",
        "Trade is locked pending authority inventory apply",
        409,
      );
    }
    return trade;
  }

  private sideOf(
    trade: TradeOffer,
    characterId: string,
  ): "initiator" | "partner" {
    if (characterId === trade.initiatorId) return "initiator";
    if (characterId === trade.partnerId) return "partner";
    throw new ForgeError("NOT_TRADE_PARTY", "Not a party to this trade", 403);
  }

  private buildTradeAuthorityHook(trade: TradeOffer): {
    note: string;
    reason: "trade";
    inventoryMutations: Array<{
      characterId: string;
      ops: Array<
        | { op: "remove"; instanceId: string; qty: number }
        | { op: "add"; templateId: string; qty: number; meta?: Record<string, unknown> }
        | { op: "move_copper"; delta: number }
      >;
    }>;
  } {
    const initiatorOps: Array<
      | { op: "remove"; instanceId: string; qty: number }
      | { op: "add"; templateId: string; qty: number; meta?: Record<string, unknown> }
      | { op: "move_copper"; delta: number }
    > = [];
    const partnerOps: typeof initiatorOps = [];

    for (const item of trade.initiatorItems) {
      initiatorOps.push({
        op: "remove",
        instanceId: item.instanceId,
        qty: item.qty,
      });
      partnerOps.push({
        op: "add",
        templateId: item.templateId,
        qty: item.qty,
        meta: item.meta,
      });
    }
    for (const item of trade.partnerItems) {
      partnerOps.push({
        op: "remove",
        instanceId: item.instanceId,
        qty: item.qty,
      });
      initiatorOps.push({
        op: "add",
        templateId: item.templateId,
        qty: item.qty,
        meta: item.meta,
      });
    }
    if (trade.initiatorCopper) {
      initiatorOps.push({ op: "move_copper", delta: -trade.initiatorCopper });
      partnerOps.push({ op: "move_copper", delta: trade.initiatorCopper });
    }
    if (trade.partnerCopper) {
      partnerOps.push({ op: "move_copper", delta: -trade.partnerCopper });
      initiatorOps.push({ op: "move_copper", delta: trade.partnerCopper });
    }

    return {
      note: "Trade locked. Authority must apply inventory mutations (reason=trade) before marking completed. Social does not mutate inventories.",
      reason: "trade",
      inventoryMutations: [
        { characterId: trade.initiatorId, ops: initiatorOps },
        { characterId: trade.partnerId, ops: partnerOps },
      ],
    };
  }
}
