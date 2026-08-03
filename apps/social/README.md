# @skyrim-forge/social

Chat, guilds, player trading, and Discord voice **API stub** (port **8084**).

v0 uses **in-memory** stores. Inventory never mutates here — when a trade locks, the response includes an `authorityHook` for `@skyrim-forge/authority` (`reason: "trade"`).

See [`docs/domains/social-economy.md`](../../docs/domains/social-economy.md).

## Run

```bash
pnpm install
pnpm --filter @skyrim-forge/protocol build
pnpm --filter @skyrim-forge/shared build
pnpm --filter @skyrim-forge/social dev
```

Default port: **8084** (`SOCIAL_PORT` / `DEFAULT_PORTS.social`).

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
| `SOCIAL_PORT` or `PORT` | `8084` | HTTP listen port |

## HTTP API

| Method | Path | Notes |
|--------|------|-------|
| `GET` | `/health` | Liveness |
| `GET` | `/chat/boilerplate` | Controller dropdown phrase ids |
| `POST` | `/chat/send` | `{ characterId, channel, body?, toCharacterId?, guildId?, boilerplateId? }` |
| `GET` | `/chat/recent?channel=` | Channels: `local` `yell` `whisper` `guild` `world` `system` |
| `POST` | `/guilds` | `{ name, founderCharacterId }` |
| `POST` | `/guilds/:id/join` | `{ characterId }` |
| `GET` | `/guilds/:id` | Summary + members |
| `POST` | `/trade/open` | `{ initiatorId, partnerId }` |
| `POST` | `/trade/:id/offer` | `{ characterId, items[], copper }` — resets ready flags |
| `POST` | `/trade/:id/ready` | Both ready → `status: "locked"` + `authorityHook` |
| `POST` | `/trade/:id/cancel` | Party cancel |
| `POST` | `/voice/session` | `{ characterId, range, discordUserId? }` — contract only |

### Trade → authority integration

Trades stay `open` until both parties ready, then `locked`. Social does **not** set `completed`. Gateway/orchestrator should call authority `POST /inventory/mutate` for each party with `reason: "trade"` using the returned ops, then (future) mark the trade completed.

## Stub honesty

- No Discord SDK / spatial audio runtime — `rangeMeters` is an attenuation contract (`whisper` 3m, `local` 20m, `yell` 60m).
- Chat range filtering by world position is not applied in this service (world-server presence + client UI).
- No durable Postgres; restart clears state.
