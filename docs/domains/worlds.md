# Worlds & regional hosting

## Role

The world server owns **logical world instances**, **join / hop / leave**, **soft capacity** (~1500 players per world), and **hot presence**. Durable character location and billing gates live elsewhere (Postgres / accounts); this service answers “which shard am I on?” and “can I enter?”.

## v0 (what runs today)

- Single Node process (`apps/world-server`) simulating **20** worlds: `world-01` … `world-20`.
- In-memory presence + hop cooldowns; **no Docker required**.
- Optional Redis (`REDIS_URL`) mirrors presence hashes; if Redis is down or unset, the process continues in memory.
- Lifecycle labels: `warming` | `open` | `full` | `draining` | `offline` (seeded + capacity-driven `full`).
- Soft cap and hop cooldown come from `@skyrim-forge/protocol` (`WORLDS.softCap`, `WORLDS.hopCooldownSec`).

This is an intentional **local simulation**, not a production multi-region fleet.

## Target: Google regional hosting

### Layout

| Concern | Target design |
|---------|----------------|
| Regions | Multiple GCE regions (e.g. `us-central1`, `europe-west1`, `asia-northeast1`) tagged on each world |
| Worlds per region | Several shard VMs / MIG replicas; world ID sticky to a region |
| Capacity | Soft cap ~1500; mark `full`, spin / open more shards when regional utilization is high |
| Presence | Redis (Memorystore) per region for hot sets; cross-region hops are explicit player actions |
| Durability | Character home / last world in Postgres; Redis is ephemeral |

### Autoscaling

- **MIG + autoscaler** on CPU / custom metrics (players per world, join reject rate).
- Warm pool: keep a few `warming` instances ready so open-world latency stays low.
- Drain path: set `draining`, block new joins, hop or logout remaining players, then `offline`.

### Sticky sessions

- Players bind to a **world ID**, not an arbitrary load-balanced pod.
- Gateway / LB routes by world ID (consistent hash or control-plane map) so presence and simulation stay on one authority.
- Hop = controlled move: leave source world, join destination (cooldown + capacity checks), update sticky mapping.

### Honesty gap

Production GCE regional autoscaling, Memorystore topology, and sticky control plane are **design only** in v0. The runnable code is the single-process sim above so the monorepo can exercise join/hop/capacity without cloud credentials.

## API surface (service)

See [apps/world-server/README.md](../../apps/world-server/README.md). Gateway proxies `/worlds/*` to this service (`DEFAULT_PORTS.worldServer` = **8082**).
