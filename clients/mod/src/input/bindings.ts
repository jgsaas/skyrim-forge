import { FORGE_ACTIONS, type ForgeAction, type InputDeviceFamily } from "./actions.js";

/** Abstract binding tokens — mapped later by the native SKSE / input layer. */
export type BindingToken =
  | `key:${string}`
  | `mouse:${string}`
  | `xbox:${string}`
  | `ps:${string}`
  | `axis:${string}`;

export interface DeviceBindings {
  primary: BindingToken[];
  /** Optional alternate (e.g. hold vs tap) — still same device family. */
  secondary?: BindingToken[];
}

export type ActionBindingMap = Record<
  ForgeAction,
  Record<InputDeviceFamily, DeviceBindings>
>;

/**
 * Default equal binding table.
 * Every ForgeAction has mkb + xbox + playstation entries — no keyboard-only actions.
 */
export const DEFAULT_BINDINGS: ActionBindingMap = {
  move: {
    mkb: { primary: ["key:w", "key:a", "key:s", "key:d"] },
    xbox: { primary: ["axis:leftStick"] },
    playstation: { primary: ["axis:leftStick"] },
  },
  look: {
    mkb: { primary: ["mouse:delta"] },
    xbox: { primary: ["axis:rightStick"] },
    playstation: { primary: ["axis:rightStick"] },
  },
  jump: {
    mkb: { primary: ["key:space"] },
    xbox: { primary: ["xbox:a"] },
    playstation: { primary: ["ps:cross"] },
  },
  sprint: {
    mkb: { primary: ["key:lshift"] },
    xbox: { primary: ["xbox:ls"] },
    playstation: { primary: ["ps:l3"] },
  },
  sneak: {
    mkb: { primary: ["key:lctrl"] },
    xbox: { primary: ["xbox:rs"] },
    playstation: { primary: ["ps:r3"] },
  },
  attack: {
    mkb: { primary: ["mouse:left"] },
    xbox: { primary: ["xbox:rt"] },
    playstation: { primary: ["ps:r2"] },
  },
  block: {
    mkb: { primary: ["mouse:right"] },
    xbox: { primary: ["xbox:lt"] },
    playstation: { primary: ["ps:l2"] },
  },
  interact: {
    mkb: { primary: ["key:e"] },
    xbox: { primary: ["xbox:a"] },
    playstation: { primary: ["ps:cross"] },
  },
  sheathe: {
    mkb: { primary: ["key:r"] },
    xbox: { primary: ["xbox:x"] },
    playstation: { primary: ["ps:square"] },
  },
  shout: {
    mkb: { primary: ["key:z"] },
    xbox: { primary: ["xbox:rb"] },
    playstation: { primary: ["ps:r1"] },
  },
  readyWeapon: {
    mkb: { primary: ["key:f"] },
    xbox: { primary: ["xbox:lb"] },
    playstation: { primary: ["ps:l1"] },
  },
  openInventory: {
    mkb: { primary: ["key:tab"] },
    xbox: { primary: ["xbox:b"] },
    playstation: { primary: ["ps:circle"] },
  },
  openMap: {
    mkb: { primary: ["key:m"] },
    xbox: { primary: ["xbox:back"] },
    playstation: { primary: ["ps:share"] },
  },
  openJournal: {
    mkb: { primary: ["key:j"] },
    xbox: { primary: ["xbox:y"] },
    playstation: { primary: ["ps:triangle"] },
  },
  openMagic: {
    mkb: { primary: ["key:p"] },
    xbox: { primary: ["xbox:dpad_up"] },
    playstation: { primary: ["ps:dpad_up"] },
  },
  openSkills: {
    mkb: { primary: ["key:k"] },
    xbox: { primary: ["xbox:dpad_right"] },
    playstation: { primary: ["ps:dpad_right"] },
  },
  openSocial: {
    mkb: { primary: ["key:o"] },
    xbox: { primary: ["xbox:dpad_left"] },
    playstation: { primary: ["ps:dpad_left"] },
  },
  openTrade: {
    mkb: { primary: ["key:t"] },
    xbox: { primary: ["xbox:dpad_down"] },
    playstation: { primary: ["ps:dpad_down"] },
  },
  quickSave: {
    mkb: { primary: ["key:f5"] },
    xbox: { primary: ["xbox:back", "xbox:y"] },
    playstation: { primary: ["ps:share", "ps:triangle"] },
  },
  quickLoad: {
    mkb: { primary: ["key:f9"] },
    xbox: { primary: ["xbox:back", "xbox:x"] },
    playstation: { primary: ["ps:share", "ps:square"] },
  },
  pauseMenu: {
    mkb: { primary: ["key:escape"] },
    xbox: { primary: ["xbox:start"] },
    playstation: { primary: ["ps:options"] },
  },
  chatOpen: {
    mkb: { primary: ["key:enter"] },
    xbox: { primary: ["xbox:back", "xbox:a"] },
    playstation: { primary: ["ps:share", "ps:cross"] },
  },
  chatSend: {
    mkb: { primary: ["key:enter"] },
    xbox: { primary: ["xbox:a"] },
    playstation: { primary: ["ps:cross"] },
  },
  chatCyclePhrase: {
    mkb: { primary: ["key:pageup", "key:pagedown"] },
    xbox: { primary: ["xbox:lb", "xbox:rb"] },
    playstation: { primary: ["ps:l1", "ps:r1"] },
  },
  chatConfirmPhrase: {
    mkb: { primary: ["key:enter"] },
    xbox: { primary: ["xbox:a"] },
    playstation: { primary: ["ps:cross"] },
  },
  voicePushToTalk: {
    mkb: { primary: ["key:v"] },
    xbox: { primary: ["xbox:ls"] },
    playstation: { primary: ["ps:l3"] },
  },
  worldHopMenu: {
    mkb: { primary: ["key:h"] },
    xbox: { primary: ["xbox:back", "xbox:b"] },
    playstation: { primary: ["ps:share", "ps:circle"] },
  },
  acceptPrompt: {
    mkb: { primary: ["key:e", "key:enter"] },
    xbox: { primary: ["xbox:a"] },
    playstation: { primary: ["ps:cross"] },
  },
  cancelPrompt: {
    mkb: { primary: ["key:escape"] },
    xbox: { primary: ["xbox:b"] },
    playstation: { primary: ["ps:circle"] },
  },
  uiNavigateUp: {
    mkb: { primary: ["key:up"] },
    xbox: { primary: ["xbox:dpad_up", "axis:leftStickUp"] },
    playstation: { primary: ["ps:dpad_up", "axis:leftStickUp"] },
  },
  uiNavigateDown: {
    mkb: { primary: ["key:down"] },
    xbox: { primary: ["xbox:dpad_down", "axis:leftStickDown"] },
    playstation: { primary: ["ps:dpad_down", "axis:leftStickDown"] },
  },
  uiNavigateLeft: {
    mkb: { primary: ["key:left"] },
    xbox: { primary: ["xbox:dpad_left", "axis:leftStickLeft"] },
    playstation: { primary: ["ps:dpad_left", "axis:leftStickLeft"] },
  },
  uiNavigateRight: {
    mkb: { primary: ["key:right"] },
    xbox: { primary: ["xbox:dpad_right", "axis:leftStickRight"] },
    playstation: { primary: ["ps:dpad_right", "axis:leftStickRight"] },
  },
};

export function getBindingsFor(
  action: ForgeAction,
  device: InputDeviceFamily,
  map: ActionBindingMap = DEFAULT_BINDINGS,
): DeviceBindings {
  return map[action][device];
}

export function listActions(): readonly ForgeAction[] {
  return FORGE_ACTIONS;
}
