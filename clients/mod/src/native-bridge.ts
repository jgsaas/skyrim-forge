import type { ForgeAction } from "./input/actions.js";
import type { ChatBoilerplatePhrase } from "./input/chat-phrases.js";

/**
 * TypeScript “native bridge” — documents the hooks a real SKSE C++ plugin
 * would expose to the Forge client layer.
 *
 * Honesty: nothing here injects into Skyrim.exe. Implementations in v0 are
 * no-ops or log-only. See `skse/README.md` and `skse/include/SkyrimForgePlugin.h`.
 */

export type BridgeConnectionState =
  | "disconnected"
  | "connecting"
  | "connected"
  | "stub";

export interface PlayerPoseStub {
  x: number;
  y: number;
  z: number;
  yaw: number;
  worldId: string | null;
}

export interface NativeBridgeEvents {
  onAction: (action: ForgeAction, pressed: boolean) => void;
  onChatPhrase: (phrase: ChatBoilerplatePhrase) => void;
  onConnectionChange: (state: BridgeConnectionState) => void;
}

/**
 * Contract the SKSE plugin (or a mock) must satisfy for the launcher/mod UI.
 */
export interface SkyrimForgeNativeBridge {
  readonly version: string;
  getConnectionState(): BridgeConnectionState;
  /** Request attach to a running Skyrim SE + SKSE process — stubbed. */
  attach(): Promise<BridgeConnectionState>;
  detach(): Promise<void>;
  /** Forward a Forge action into the game input path — stubbed. */
  injectAction(action: ForgeAction, pressed: boolean): void;
  /** Read local player pose for authority sync — returns stub zeros. */
  readPlayerPose(): PlayerPoseStub;
  /** Subscribe to native events (input, etc.). */
  subscribe(events: Partial<NativeBridgeEvents>): () => void;
}

/** In-process mock used by tests and the launcher when no SKSE plugin exists. */
export class StubNativeBridge implements SkyrimForgeNativeBridge {
  readonly version = "0.1.0-stub";
  private state: BridgeConnectionState = "stub";
  private listeners: Partial<NativeBridgeEvents> = {};

  getConnectionState(): BridgeConnectionState {
    return this.state;
  }

  async attach(): Promise<BridgeConnectionState> {
    this.state = "stub";
    this.listeners.onConnectionChange?.(this.state);
    return this.state;
  }

  async detach(): Promise<void> {
    this.state = "disconnected";
    this.listeners.onConnectionChange?.(this.state);
  }

  injectAction(action: ForgeAction, pressed: boolean): void {
    this.listeners.onAction?.(action, pressed);
  }

  readPlayerPose(): PlayerPoseStub {
    return { x: 0, y: 0, z: 0, yaw: 0, worldId: null };
  }

  subscribe(events: Partial<NativeBridgeEvents>): () => void {
    this.listeners = { ...this.listeners, ...events };
    return () => {
      this.listeners = {};
    };
  }
}
