/**
 * Canonical Forge client actions.
 *
 * Policy: every action MUST be usable with gamepad (Xbox / DualShock-class)
 * and MKB. There are no keyboard-only or mouse-only exclusive features.
 */

export const FORGE_ACTIONS = [
  "move",
  "look",
  "jump",
  "sprint",
  "sneak",
  "attack",
  "block",
  "interact",
  "sheathe",
  "shout",
  "readyWeapon",
  "openInventory",
  "openMap",
  "openJournal",
  "openMagic",
  "openSkills",
  "openSocial",
  "openTrade",
  "quickSave",
  "quickLoad",
  "pauseMenu",
  "chatOpen",
  "chatSend",
  "chatCyclePhrase",
  "chatConfirmPhrase",
  "voicePushToTalk",
  "worldHopMenu",
  "acceptPrompt",
  "cancelPrompt",
  "uiNavigateUp",
  "uiNavigateDown",
  "uiNavigateLeft",
  "uiNavigateRight",
] as const;

export type ForgeAction = (typeof FORGE_ACTIONS)[number];

export type InputDeviceFamily = "mkb" | "xbox" | "playstation";

export interface ActionMeta {
  id: ForgeAction;
  description: string;
  /** Category for UI grouping */
  category: "movement" | "combat" | "menu" | "social" | "system" | "ui";
}

export const ACTION_META: Record<ForgeAction, ActionMeta> = {
  move: {
    id: "move",
    description: "Locomotion (WASD / left stick)",
    category: "movement",
  },
  look: {
    id: "look",
    description: "Camera look (mouse / right stick)",
    category: "movement",
  },
  jump: { id: "jump", description: "Jump", category: "movement" },
  sprint: { id: "sprint", description: "Sprint", category: "movement" },
  sneak: { id: "sneak", description: "Sneak / crouch", category: "movement" },
  attack: { id: "attack", description: "Primary attack", category: "combat" },
  block: { id: "block", description: "Block / ward", category: "combat" },
  interact: {
    id: "interact",
    description: "Activate / talk / loot",
    category: "combat",
  },
  sheathe: {
    id: "sheathe",
    description: "Sheathe / draw",
    category: "combat",
  },
  shout: { id: "shout", description: "Shout / power", category: "combat" },
  readyWeapon: {
    id: "readyWeapon",
    description: "Ready weapon",
    category: "combat",
  },
  openInventory: {
    id: "openInventory",
    description: "Inventory",
    category: "menu",
  },
  openMap: { id: "openMap", description: "Map", category: "menu" },
  openJournal: {
    id: "openJournal",
    description: "Journal / quests",
    category: "menu",
  },
  openMagic: { id: "openMagic", description: "Magic menu", category: "menu" },
  openSkills: {
    id: "openSkills",
    description: "Skills / XP panel",
    category: "menu",
  },
  openSocial: {
    id: "openSocial",
    description: "Social / guild panel",
    category: "social",
  },
  openTrade: {
    id: "openTrade",
    description: "Trade / Grand Exchange",
    category: "social",
  },
  quickSave: {
    id: "quickSave",
    description: "Quick save (server-aware stub)",
    category: "system",
  },
  quickLoad: {
    id: "quickLoad",
    description: "Quick load (server-aware stub)",
    category: "system",
  },
  pauseMenu: {
    id: "pauseMenu",
    description: "Pause / system menu",
    category: "system",
  },
  chatOpen: {
    id: "chatOpen",
    description: "Open chat (text or phrase wheel)",
    category: "social",
  },
  chatSend: {
    id: "chatSend",
    description: "Send chat / confirm phrase",
    category: "social",
  },
  chatCyclePhrase: {
    id: "chatCyclePhrase",
    description: "Cycle controller boilerplate phrases",
    category: "social",
  },
  chatConfirmPhrase: {
    id: "chatConfirmPhrase",
    description: "Confirm selected boilerplate phrase",
    category: "social",
  },
  voicePushToTalk: {
    id: "voicePushToTalk",
    description: "Push-to-talk (Discord voice stub)",
    category: "social",
  },
  worldHopMenu: {
    id: "worldHopMenu",
    description: "Open world hop UI",
    category: "system",
  },
  acceptPrompt: {
    id: "acceptPrompt",
    description: "Accept dialog / trade ready",
    category: "ui",
  },
  cancelPrompt: {
    id: "cancelPrompt",
    description: "Cancel / back",
    category: "ui",
  },
  uiNavigateUp: {
    id: "uiNavigateUp",
    description: "UI navigate up",
    category: "ui",
  },
  uiNavigateDown: {
    id: "uiNavigateDown",
    description: "UI navigate down",
    category: "ui",
  },
  uiNavigateLeft: {
    id: "uiNavigateLeft",
    description: "UI navigate left",
    category: "ui",
  },
  uiNavigateRight: {
    id: "uiNavigateRight",
    description: "UI navigate right",
    category: "ui",
  },
};
