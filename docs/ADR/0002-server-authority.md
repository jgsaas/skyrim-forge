# ADR 0002: Server authority and trust boundaries

## Status

Accepted

## Context

Multiplayer inventory, drops, location, and economy must resist client tampering.

## Decision

- Clients are untrusted. All persistent mutations require server ACK.
- `apps/authority` validates requests before world/economy apply them.
- Validation covers: inventory mutations, loot rolls, position deltas (speed/teleport checks), trade integrity.
- No kernel anti-cheat in-repo; honest documentation of client trust limits.

## Consequences

- Slight latency on mutations; stronger fairness
- Mod layer must wait for server confirmations before committing local UI state
