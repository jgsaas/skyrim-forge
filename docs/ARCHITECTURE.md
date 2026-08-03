# Skyrim Forge Architecture

> **Disclaimer:** Skyrim and related trademarks belong to Bethesda Softworks / ZeniMax.
> This project is an independent fan effort and claims no ownership of Bethesda IP.
> No copyrighted game assets are distributed by this repository.

## Goals (v0 platform)

A runnable local monorepo that implements:

- Account creation (email/password) and prepaid playtime billing stubs
- Authoritative world servers with multi-world hopping and capacity limits
- Server-side validation of inventory, drops, and location
- Social / economy surfaces: chat, guild chat, player trading, Grand Exchange, NPC shops
- OSRS-style exponential XP and skill stubs (including spell/enchantment hooks)
- Custom launcher + mod packaging stubs (SKSE-oriented; no piracy tooling)
- Equal gamepad / MKB input contract for the client layer

## Stack (pragmatic, locally runnable)

| Layer | Choice | Rationale |
|-------|--------|-----------|
| Language | TypeScript (Node 20+) | Fast iteration, shared types across services & clients |
| Package manager | pnpm workspaces | Strict monorepo boundaries |
| HTTP / realtime | Fastify + WebSocket (`@fastify/websocket`) | Lightweight, typed, easy to test |
| Validation | Zod | Runtime + static contracts shared via `@skyrim-forge/protocol` |
| Persistence | PostgreSQL (accounts, economy, inventory) + Redis (sessions, world presence) | Durable + hot path |
| Local orchestration | Docker Compose | One-command postgres/redis + optional service mesh |
| Launcher | Electron (scaffold) | Cross-platform installer UX without shipping Skyrim binaries |
| Mod layer | SKSE plugin stub + Vortex-friendly package manifest | Honest stubs where native injection is required |
| Tests | Vitest | Unit/integration for services |

Native Skyrim.exe injection, real Discord SDK voice, and live payment rails remain **stubbed** with clear interfaces.

## Monorepo layout

```
skyrim-forge/
  apps/
    gateway/          # Edge HTTP/WS entry, auth middleware, route fan-out
    world-server/     # World instances, hopping, capacity (~1500)
    authority/        # Anti-cheat validation (inventory/drops/location)
    accounts/         # Auth + prepaid billing (6-min increments)
    social/           # Chat, guild chat, player trade UI APIs
    economy/          # NPC shops, controlled economy, Grand Exchange
    skills/           # XP curves, skills, spell/enchant hooks
  clients/
    launcher/         # Custom launcher (download/install/update)
    mod/              # SKSE-oriented mod package + input contract
  packages/
    protocol/         # Shared Zod schemas + message types
    shared/           # Config helpers, errors, constants
    db/               # SQL migrations + typed query helpers
  docs/               # Architecture, ADRs, domain READMEs
  scripts/            # Dev bootstrap
  docker-compose.yml
```

## Trust model

```
Client (Skyrim + Forge mod) ──untrusted──► Gateway ──► Authority
                                              │
                    ┌─────────────────────────┼─────────────────────────┐
                    ▼                         ▼                         ▼
              World Server              Accounts/Billing            Social/Economy/Skills
                    │                         │                         │
                    └─────────────────────────┴─────────────────────────┘
                                          PostgreSQL / Redis
```

**Server authority:** Client may *request* actions. Server decides outcomes for drops, inventory mutations, position acceptance, XP awards, trades, and shop purchases. Clients never mint items or XP locally in a way that persists without server ACK.

## World model

- Target: ~20 parallel worlds, ~1500 players each (soft capacity enforced in `world-server`).
- Regional hosting design assumes Google Cloud regions; v0 uses a single local process with logical world IDs.
- Players may hop worlds subject to cooldown, capacity, and account playtime remaining.
- Presence tracked in Redis; durable character location in Postgres.

## Protocol conventions

- All wire messages live in `packages/protocol` as Zod schemas.
- Envelope: `{ v: 1, type: string, ts: number, payload: T }`
- Errors: `{ code: string, message: string, details?: unknown }`
- IDs: UUIDv4 strings
- Currency: integer **copper** (1 septim = 100 copper) to avoid float money
- Playtime: billed in **6-minute ticks** at **$0.10/hour** ⇒ **$0.01 per tick**

## Package ownership (agents)

| Package / path | Owner |
|----------------|-------|
| `apps/world-server` | Agent 2 |
| `clients/launcher`, `clients/mod` | Agent 3 |
| `apps/social`, `apps/economy` | Agent 4 |
| `apps/skills` | Agent 5 |
| `docs/**`, root README/CONTRIBUTING, theme | Agent 6 |
| `apps/authority` | Agent 7 |
| `apps/accounts` | Agent 8 |
| `packages/protocol`, `packages/shared`, `packages/db`, `apps/gateway`, root tooling | Agent 1 (lead) + integration |

Agents must not edit outside their ownership without lead coordination.

## Local run (target)

```bash
pnpm install
docker compose up -d
pnpm db:migrate
pnpm dev
```

See each app's README for service-specific ports and env vars.

## What remains stubbed (honest gaps)

- Real SKSE / Papyrus integration inside Skyrim SE
- Discord voice SDK with spatial attenuation (API contract only)
- Live card processors (mock prepaid credit provider only)
- Kernel-level anti-cheat (server validation only)
- Production GCE regional autoscaling (design docs + local sim)
