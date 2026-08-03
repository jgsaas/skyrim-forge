# Skyrim Forge

An MMORPG platform built on *The Elder Scrolls V: Skyrim Special Edition* — multiplayer Tamriel with server authority, a controlled economy, and equal gamepad / mouse-and-keyboard support.

> **Disclaimer:** Skyrim and related trademarks belong to Bethesda Softworks / ZeniMax.
> This project is an independent fan effort and claims no ownership of Bethesda IP.
> No copyrighted game assets are distributed by this repository.

## Vision

Forge the roads between worlds — one mod, many realms, server-ruled steel.

- All native maps open (Tamriel, Solstheim, and more)
- Multiplayer worlds (~1500 players each) with global hosting for lower latency
- Multi-world hopping between parallel instances (~20 worlds)
- Server-authoritative gameplay (drops, inventory, location)
- Exponential leveling inspired by OSRS, with all skills and native spells/enchantments
- Controlled NPC economy, shopkeeper trading, and player Grand Exchange / auction house
- PvP and PvE (protected shopkeepers and most humanoid NPCs)
- Equal gamepad and mouse/keyboard support
- Text chat, guild chat, and Discord-based voice with location-limited range
- One character per account; playtime-funded servers via prepaid credits ($0.10/hour, 6-minute ticks)

Historical planning notes (source of vision): [`SkyrimForge_ideas.txt`](SkyrimForge_ideas.txt).

## Status

**v0 platform scaffold** — monorepo, shared protocol, Dockerized Postgres/Redis, and service stubs. Native Skyrim injection, live payments, and production regional hosting remain intentionally stubbed. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for stack, trust model, and honest gaps.

## Architecture

Server-authoritative services behind a gateway; clients are untrusted. Full layout, protocol conventions, and trust diagram live in:

- **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)** — stack, monorepo map, world model, stubs
- **[docs/AGENT_OWNERSHIP.md](docs/AGENT_OWNERSHIP.md)** — who owns which package
- **[docs/README.md](docs/README.md)** — full documentation index
- **[docs/STYLE.md](docs/STYLE.md)** — Nordic/forge voice, terminology, disclaimer boilerplate

## Monorepo map

```
skyrim-forge/
  apps/
    gateway/          # Edge HTTP/WS entry, auth middleware, route fan-out
    world-server/     # World instances, hopping, capacity (~1500)
    authority/        # Anti-cheat validation (inventory/drops/location)
    accounts/         # Auth + prepaid billing (6-min ticks)
    social/           # Chat, guild chat, player trade APIs
    economy/          # NPC shops, controlled economy, Grand Exchange
    skills/           # XP curves, skills, spell/enchant hooks
  clients/
    launcher/         # Custom launcher (download/install/update)
    mod/              # SKSE-oriented mod package + input contract
  packages/
    protocol/         # Shared Zod schemas + message types
    shared/           # Config helpers, errors, constants
    db/               # SQL migrations + typed query helpers
  docs/               # Architecture, ADRs, domain notes, style
  scripts/            # Dev bootstrap
  docker-compose.yml
```

## Run locally

**Requirements:** Node 20+, [pnpm](https://pnpm.io) 9+, Docker Compose.

```bash
# From repo root
cp .env.example .env   # if you do not already have a .env
pnpm install
docker compose up -d
pnpm db:migrate
pnpm dev
```

- Gateway default: `http://localhost:8080`
- Postgres: `localhost:5432` · Redis: `localhost:6379` (see `.env.example`)
- Per-service ports and env: each app’s `README.md`

Useful scripts: `pnpm test`, `pnpm typecheck`, `pnpm build`.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for agent/human ownership, commit style, and branch rules. Do not force-push `main`.

## License

TBD — project is under active scaffolding. Bethesda IP remains with its owners; this repo ships no game binaries or copyrighted assets.
