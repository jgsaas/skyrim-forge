# Domain: Accounts & prepaid billing

Owner: **Agent 8** (`apps/accounts/**`). ADR: [0003-billing-and-accounts.md](../ADR/0003-billing-and-accounts.md).

## Responsibilities

- Email/password registration and login (bcrypt hashes, JWT access + refresh)
- Exactly **one character per account**
- Prepaid playtime credits in integer **cents**
- Mock payment top-ups and 6-minute tick consumption with a durable-looking ledger (in-memory in v0)

## Protocol (`@skyrim-forge/protocol`)

| Schema | Use |
|--------|-----|
| `RegisterRequestSchema` | `POST /register` |
| `LoginRequestSchema` | `POST /login` |
| `AuthTokensSchema` | Login/register response tokens |
| `AccountSummarySchema` | `/me` and nested account payloads |
| `TopUpRequestSchema` | `POST /billing/topup` (`provider: "mock"`) |
| `BillingTickSchema` | `POST /billing/tick` result |
| `BILLING` | Shared constants |

Character create body is local to the service: `{ name: string }` (1–32 chars). `characterId` on the summary is a UUID or `null`.

## Tick math

From architecture / ADR:

| Constant | Value | Meaning |
|----------|-------|---------|
| `BILLING.usdPerHour` | `0.1` | $0.10 per hour of playtime |
| `BILLING.tickSeconds` | `360` | One billing quantum = 6 minutes |
| `BILLING.centsPerTick` | `1` | $0.01 per tick |

Derived:

\[
\frac{\$0.10}{\mathrm{hour}} \times \frac{6\ \mathrm{min}}{60\ \mathrm{min}} = \$0.01 = 1\ \mathrm{cent\ per\ tick}
\]

```
remainingTicks = floor(creditCents / BILLING.centsPerTick)
```

Gateway should refuse new gameplay sessions when `remainingTicks < 1`, with grace disconnect after the current tick (see ADR).

## Ledger

| Kind | `deltaCents` | When |
|------|--------------|------|
| `topup` | `+amountCents` | Successful mock charge |
| `tick` | `-centsPerTick` | Successful `POST /billing/tick` |

Insufficient funds on tick → HTTP **402** `INSUFFICIENT_CREDITS`.

## PaymentProvider (production swap)

```ts
interface PaymentProvider {
  readonly name: string;
  charge(amountCents: number): Promise<PaymentResult>;
}
```

v0 ships `MockPaymentProvider` only — always succeeds for positive integer cents and returns a `mock_*` reference. **No live card processing.**

To go to production:

1. Implement `PaymentProvider` against your PSP (Stripe, etc.)
2. Inject it into `buildApp({ payment })` instead of the mock
3. Keep ledger + credit mutation server-side after a confirmed capture
4. Move `MemoryStore` to Postgres (`packages/db`) without changing route contracts

## Persistence (v0)

In-memory `MemoryStore`. No Docker/Postgres required to run or test. Optional later: same API surface backed by `packages/db`.

## Auth notes

- Passwords hashed with **bcryptjs** (cost 10)
- Access JWT: `typ: "access"`, secret `JWT_ACCESS_SECRET`
- Refresh JWT: `typ: "refresh"`, secret `JWT_REFRESH_SECRET` (issued; refresh endpoint can land later)
- Protected routes require `Authorization: Bearer <accessToken>`

## Ports

Default **8081** (`DEFAULT_PORTS.accounts`). Gateway proxies `/accounts/*` → this service.
