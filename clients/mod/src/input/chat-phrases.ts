/**
 * Controller-friendly boilerplate chat phrases.
 *
 * Agent 4 (social) can consume these via `boilerplateId` on chat messages
 * (`SendChatRequest.boilerplateId` in @skyrim-forge/protocol). Controllers
 * cycle with chatCyclePhrase and confirm with chatConfirmPhrase — no keyboard
 * required for basic social presence.
 */

export interface ChatBoilerplatePhrase {
  id: string;
  body: string;
  /** Optional channel hint for UI defaults */
  preferredChannel?: "local" | "yell" | "guild" | "world";
  tags: string[];
}

export const CHAT_BOILERPLATE_PHRASES: readonly ChatBoilerplatePhrase[] = [
  {
    id: "greet",
    body: "Hello, traveler.",
    preferredChannel: "local",
    tags: ["social", "greeting"],
  },
  {
    id: "thanks",
    body: "Thank you!",
    preferredChannel: "local",
    tags: ["social"],
  },
  {
    id: "follow",
    body: "Follow me.",
    preferredChannel: "local",
    tags: ["party"],
  },
  {
    id: "wait",
    body: "Please wait a moment.",
    preferredChannel: "local",
    tags: ["party"],
  },
  {
    id: "help",
    body: "I need help!",
    preferredChannel: "yell",
    tags: ["combat", "urgent"],
  },
  {
    id: "good_fight",
    body: "Good fight.",
    preferredChannel: "local",
    tags: ["combat"],
  },
  {
    id: "trade_open",
    body: "Looking to trade.",
    preferredChannel: "local",
    tags: ["economy"],
  },
  {
    id: "ge_check",
    body: "Checking the Grand Exchange.",
    preferredChannel: "local",
    tags: ["economy"],
  },
  {
    id: "world_hop",
    body: "Hopping worlds — be right back.",
    preferredChannel: "local",
    tags: ["system"],
  },
  {
    id: "afk",
    body: "Stepping away briefly.",
    preferredChannel: "local",
    tags: ["system"],
  },
  {
    id: "guild_ready",
    body: "Ready for guild activity.",
    preferredChannel: "guild",
    tags: ["guild"],
  },
  {
    id: "congrats",
    body: "Congratulations!",
    preferredChannel: "local",
    tags: ["social"],
  },
] as const;

export function getPhraseById(
  id: string,
): ChatBoilerplatePhrase | undefined {
  return CHAT_BOILERPLATE_PHRASES.find((p) => p.id === id);
}

export function listPhraseIds(): string[] {
  return CHAT_BOILERPLATE_PHRASES.map((p) => p.id);
}

/** Cycle helper for controller phrase wheel. */
export function cyclePhraseId(
  currentId: string | null,
  delta: 1 | -1,
): string {
  const ids = listPhraseIds();
  if (ids.length === 0) {
    throw new Error("No boilerplate phrases configured");
  }
  if (!currentId) return ids[0]!;
  const idx = ids.indexOf(currentId);
  const base = idx < 0 ? 0 : idx;
  const next = (base + delta + ids.length) % ids.length;
  return ids[next]!;
}
