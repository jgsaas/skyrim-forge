import { FORGE_ACTIONS, type ForgeAction, type InputDeviceFamily } from "./actions.js";
import {
  DEFAULT_BINDINGS,
  type ActionBindingMap,
  type DeviceBindings,
} from "./bindings.js";

const DEVICE_FAMILIES: InputDeviceFamily[] = ["mkb", "xbox", "playstation"];

export interface ParityViolation {
  action: ForgeAction;
  device: InputDeviceFamily;
  reason: string;
}

export interface ParityReport {
  ok: boolean;
  actionsChecked: number;
  violations: ParityViolation[];
}

function hasBindings(b: DeviceBindings | undefined): boolean {
  return Boolean(b && Array.isArray(b.primary) && b.primary.length > 0);
}

/**
 * Enforce equal input contract: every action has non-empty primary bindings
 * for MKB, Xbox, and PlayStation families. Rejects keyboard-only features.
 */
export function checkBindingParity(
  map: ActionBindingMap = DEFAULT_BINDINGS,
): ParityReport {
  const violations: ParityViolation[] = [];

  for (const action of FORGE_ACTIONS) {
    const entry = map[action];
    if (!entry) {
      for (const device of DEVICE_FAMILIES) {
        violations.push({
          action,
          device,
          reason: "Missing action binding entry",
        });
      }
      continue;
    }

    for (const device of DEVICE_FAMILIES) {
      if (!hasBindings(entry[device])) {
        violations.push({
          action,
          device,
          reason: `No primary bindings for ${device}`,
        });
      }
    }

    // Explicit policy: gamepad families must not be empty while MKB is filled.
    if (
      hasBindings(entry.mkb) &&
      (!hasBindings(entry.xbox) || !hasBindings(entry.playstation))
    ) {
      violations.push({
        action,
        device: !hasBindings(entry.xbox) ? "xbox" : "playstation",
        reason: "Keyboard/mouse binding exists without full gamepad parity",
      });
    }
  }

  return {
    ok: violations.length === 0,
    actionsChecked: FORGE_ACTIONS.length,
    violations,
  };
}

/** Throws if parity fails — useful for CI / build gates. */
export function assertBindingParity(
  map: ActionBindingMap = DEFAULT_BINDINGS,
): void {
  const report = checkBindingParity(map);
  if (!report.ok) {
    const detail = report.violations
      .map((v) => `${v.action}/${v.device}: ${v.reason}`)
      .join("; ");
    throw new Error(`Input binding parity failed: ${detail}`);
  }
}
