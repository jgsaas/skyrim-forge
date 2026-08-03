# @skyrim-forge/authority

Server-side validation for inventory, position, and loot drops (port **8083**).

Clients are untrusted. This service decides durable outcomes; there is no kernel anti-cheat in-repo. See [`docs/domains/authority.md`](../../docs/domains/authority.md) and [ADR 0002](../../docs/ADR/0002-server-authority.md).

## Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/health` | Liveness |
| `GET` | `/inventory/:characterId` | Inventory snapshot (`revision`, copper, items) |
| `POST` | `/inventory/mutate` | Apply ops with `expectedRevision` optimistic concurrency |
| `POST` | `/inventory/seed` | Dev seed helper |
| `POST` | `/position/validate` | Reject teleports / speed hacks; may return `correctedPosition` |
| `POST` | `/drops/roll` | Server loot-table roll + inventory grant |

### Example mutate

```json
{
  "characterId": "11111111-1111-4111-8111-111111111111",
  "expectedRevision": 0,
  "ops": [
    { "op": "add", "templateId": "iron_sword", "qty": 1 },
    { "op": "move_copper", "delta": 500 }
  ],
  "reason": "admin"
}
```

Stale revisions → `409` `{ "code": "REVISION_CONFLICT", ... }`.

### Example drop roll

```json
{
  "characterId": "11111111-1111-4111-8111-111111111111",
  "worldId": "world-01",
  "encounterId": "22222222-2222-4222-8222-222222222222",
  "lootTableId": "bandit_melee"
}
```

Sample tables: `bandit_melee`, `dragon_boss`, `alchemy_flask`. Client never supplies granted stacks.

## Scripts

```bash
pnpm --filter @skyrim-forge/authority dev      # tsx watch, AUTHORITY_PORT/PORT default 8083
pnpm --filter @skyrim-forge/authority build
pnpm --filter @skyrim-forge/authority start
pnpm --filter @skyrim-forge/authority test
pnpm --filter @skyrim-forge/authority typecheck
```

## Dependencies

- `@skyrim-forge/protocol` — Zod contracts
- `@skyrim-forge/shared` — env helpers, `ForgeError`, logging

## Env

| Variable | Default | Notes |
|----------|---------|-------|
| `AUTHORITY_PORT` or `PORT` | `8083` | Listen port |

v0 storage is **in-memory** (lost on restart).
