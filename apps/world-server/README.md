# World Server

Authoritative multi-world presence and capacity service for Skyrim Forge.

v0 is a **local single-process simulation** of ~20 logical worlds. Presence lives in memory; Redis is an optional mirror when `REDIS_URL` is reachable. See [docs/domains/worlds.md](../../docs/domains/worlds.md) for regional hosting design notes.

## Run

```bash
# from monorepo root
pnpm install
pnpm --filter @skyrim-forge/protocol build
pnpm --filter @skyrim-forge/shared build
pnpm --filter @skyrim-forge/world-server dev
```

Default port: **8082** (`WORLD_SERVER_PORT` / `DEFAULT_PORTS.worldServer`).

## Scripts

| Script | Command |
|--------|---------|
| `dev` | `tsx watch src/index.ts` |
| `build` | `tsc -p tsconfig.json` |
| `start` | `node dist/index.js` |
| `test` | `vitest run` |
| `typecheck` | `tsc -p tsconfig.json --noEmit` |

## Environment

| Variable | Default | Purpose |
|----------|---------|---------|
| `WORLD_SERVER_PORT` | `8082` | HTTP listen port |
| `REDIS_URL` | _(unset)_ | Optional Redis for presence mirror; ignored if connect fails |

## HTTP API

| Method | Path | Notes |
|--------|------|-------|
| `GET` | `/health` | Liveness + redis flag + world count |
| `GET` | `/worlds` | List `world-01`…`world-20` (region, playerCount, softCap 1500, status) |
| `POST` | `/worlds/join` | `{ worldId, characterId }` — reject if full / unavailable |
| `POST` | `/worlds/hop` | `{ fromWorldId, toWorldId, characterId }` — cooldown `WORLDS.hopCooldownSec` (60s) |
| `POST` | `/worlds/leave` | `{ characterId, worldId? }` |
| `GET` | `/worlds/:worldId/presence` | Sample presence list (up to 50) |

World lifecycle statuses: `warming` | `open` | `full` | `draining` | `offline`.

## Stub honesty

- No real GCE regional fleet, autoscaling, or sticky session mesh yet.
- Capacity and hop cooldown are enforced in-process only.
- Character durability / playtime gates belong to accounts + Postgres (not this service).
