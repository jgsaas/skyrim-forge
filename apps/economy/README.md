# @skyrim-forge/economy

NPC shops (controlled rates + specializations) and Grand Exchange (port **8085**).

Currency is integer **copper** (1 septim = 100 copper). Shop and GE responses include `authorityHook` payloads — this service does not own inventories.

See [`docs/domains/social-economy.md`](../../docs/domains/social-economy.md).

## Run

```bash
pnpm install
pnpm --filter @skyrim-forge/protocol build
pnpm --filter @skyrim-forge/shared build
pnpm --filter @skyrim-forge/economy dev
```

Default port: **8085** (`ECONOMY_PORT` / `DEFAULT_PORTS.economy`).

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
| `ECONOMY_PORT` or `PORT` | `8085` | HTTP listen port |

## HTTP API

| Method | Path | Notes |
|--------|------|-------|
| `GET` | `/health` | Liveness + shop / open listing counts |
| `GET` | `/shops` | All NPC shops + protected-shopkeeper note |
| `GET` | `/shops/:shopId` | Shop detail + stock |
| `POST` | `/shops/buy` | Player buys from shop (`sellRateBps`) |
| `POST` | `/shops/sell` | Player sells to shop (`buyRateBps`); body includes `templateId` for catalog pricing |
| `GET` | `/ge/listings?status=` | Listings + match fills |
| `POST` | `/ge/listings` | Create buy/sell; runs match engine |
| `POST` | `/ge/listings/:id/cancel` | `{ characterId }` owner cancel |

### Shop specializations

`general` | `weapons` | `armor` | `alchemy` | `enchanting` | `food` | `magic`

- Rates are basis points (`10000` = 100% of catalog base).
- **General** stores buy **all** categories at a reduced `buyRateBps` (default 30%).
- Specialists reject off-category sell/buy attempts.

### Protected shopkeepers

Economy documents that shopkeepers take no damage; combat/world enforcement is out of scope here. List responses include a reminder note.

### GE match rules (v0)

- Opposite side, same `templateId`, not same character.
- Buy matches cheapest sell with `sell.price ≤ buy.price`.
- Sell matches highest buy with `buy.price ≥ sell.price`.
- Fill price = **resting** order's `priceCopperEach`.
- Partial fills update `status` to `partial` / `filled`.

## Authority integration

| Flow | `reason` | Expected ops |
|------|----------|--------------|
| Shop buy | `shop` | `move_copper` (−total), `add` item |
| Shop sell | `shop` | `remove` instance, `move_copper` (+total) |
| GE fills | `ge` | Transfer item stacks + copper between buyer/seller; escrow on listing create (future) |

## Stub honesty

- In-memory shops/listings only.
- Catalog prices are a small seed table, not Skyrim FormIDs.
- No real auction UI or world GE booths yet (see domain doc for location design).
