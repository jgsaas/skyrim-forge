import type {
  PositionUpdateRequest,
  PositionValidationResult,
  Vec3,
} from "@skyrim-forge/protocol";

/** Skyrim-ish units/sec with sprint + network slack. */
export const MAX_SPEED_UNITS_PER_SEC = 600;
/** Hard single-step teleport cap. */
export const MAX_DELTA_UNITS = 2500;
/** Tolerate modest client clock skew. */
export const MAX_CLOCK_SKEW_MS = 5000;

export type PoseState = {
  position: Vec3;
  clientTs: number;
  worldId: string;
};

export class PositionValidator {
  private readonly poses = new Map<string, PoseState>();

  /** Test / seed helper. */
  setPose(characterId: string, pose: PoseState): void {
    this.poses.set(characterId, { ...pose, position: { ...pose.position } });
  }

  getPose(characterId: string): PoseState | undefined {
    const p = this.poses.get(characterId);
    return p
      ? { worldId: p.worldId, clientTs: p.clientTs, position: { ...p.position } }
      : undefined;
  }

  validate(req: PositionUpdateRequest, nowMs = Date.now()): PositionValidationResult {
    const prev = this.poses.get(req.characterId);

    if (!prev) {
      this.poses.set(req.characterId, {
        position: { ...req.position },
        clientTs: req.clientTs,
        worldId: req.worldId,
      });
      return { accepted: true };
    }

    // World hop: accept new pose as authoritative spawn (world-server gates hops).
    if (prev.worldId !== req.worldId) {
      this.poses.set(req.characterId, {
        position: { ...req.position },
        clientTs: req.clientTs,
        worldId: req.worldId,
      });
      return { accepted: true };
    }

    const dtMs = req.clientTs - prev.clientTs;
    if (dtMs < 0 && Math.abs(dtMs) > MAX_CLOCK_SKEW_MS) {
      return reject(prev.position, "CLOCK_REGRESSION");
    }

    const dtSec = Math.max(dtMs, 1) / 1000;
    const delta = distance(prev.position, req.position);

    if (delta > MAX_DELTA_UNITS) {
      return reject(prev.position, "TELEPORT_REJECTED");
    }

    const speed = delta / dtSec;
    if (speed > MAX_SPEED_UNITS_PER_SEC) {
      return reject(prev.position, "SPEED_HACK");
    }

    // Soft clock skew: still accept if movement is legal under wall clock.
    if (Math.abs(req.clientTs - nowMs) > MAX_CLOCK_SKEW_MS * 10) {
      // Extremely skewed clocks: re-evaluate under server dt.
      const serverDtSec = Math.max((nowMs - prev.clientTs) / 1000, 0.001);
      if (delta / serverDtSec > MAX_SPEED_UNITS_PER_SEC || delta > MAX_DELTA_UNITS) {
        return reject(prev.position, "CLOCK_SKEW_SPEED");
      }
    }

    this.poses.set(req.characterId, {
      position: { ...req.position },
      clientTs: Math.max(req.clientTs, prev.clientTs),
      worldId: req.worldId,
    });
    return { accepted: true };
  }
}

function distance(a: Vec3, b: Vec3): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const dz = a.z - b.z;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

function reject(corrected: Vec3, reason: string): PositionValidationResult {
  return {
    accepted: false,
    correctedPosition: { ...corrected },
    reason,
  };
}
