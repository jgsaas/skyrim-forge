# @skyrim-forge/accounts

Auth + prepaid playtime billing for Skyrim Forge. Runs on **port 8081** without Docker (in-memory store).

## Quick start

```bash
# from monorepo root
pnpm install
pnpm --filter @skyrim-forge/protocol build
pnpm --filter @skyrim-forge/shared build
pnpm --filter @skyrim-forge/accounts dev
```

## Scripts

| Script | Description |
|--------|-------------|
| `pnpm dev` | Watch mode via `tsx` |
| `pnpm build` | Compile to `dist/` |
| `pnpm start` | Run compiled server |
| `pnpm test` | Vitest (register/login, character rule, topup/tick) |
| `pnpm typecheck` | `tsc --noEmit` |

## Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/health` | — | Liveness + billing constants |
| `POST` | `/register` | — | Email/password → account + JWTs |
| `POST` | `/login` | — | Email/password → JWTs |
| `GET` | `/me` | Bearer | `AccountSummary` (credits + remaining ticks) |
| `POST` | `/character` | Bearer | Create the account's single character `{ name }` |
| `POST` | `/billing/topup` | Bearer | Mock payment → credit cents |
| `POST` | `/billing/tick` | Bearer | Consume one 6-min tick (1¢) |
| `GET` | `/billing/ledger` | Bearer | Recent ledger entries (`?limit=`) |

## Env

| Variable | Default | Notes |
|----------|---------|-------|
| `ACCOUNTS_PORT` / `PORT` | `8081` | Listen port |
| `JWT_ACCESS_SECRET` | `dev-access-secret-change-me` | Access JWT HMAC |
| `JWT_REFRESH_SECRET` | `dev-refresh-secret-change-me` | Refresh JWT HMAC |
| `JWT_ACCESS_EXPIRES_SEC` | `900` | 15 minutes |
| `JWT_REFRESH_EXPIRES_SEC` | `604800` | 7 days |

## Billing math

- **$0.10/hour** in **6-minute** increments  
- `BILLING.tickSeconds = 360`, `BILLING.centsPerTick = 1`  
- `remainingTicks = floor(creditCents / 1)`

See [docs/domains/accounts-billing.md](../../docs/domains/accounts-billing.md).
