# Domain: Authority (anti-cheat / server validation)

> Owner: Agent 7 — `apps/authority/**`, this file.

## Purpose

`@skyrim-forge/authority` is the server-side validation gate for inventory, position, and loot. Clients may *request* actions; this service decides whether they are legal and what the durable outcome is. There is **no kernel anti-cheat** in this repository — only network-visible validation.

## Trust model

```
Client (Skyrim + Forge mod)
  │  untrusted: may spoof packets, inflate loot, teleport, edit local UI
  ▼
Gateway ──► Authority ──► (ACK) World / Economy / Social
```

| Claim | Who decides |
|-------|-------------|
| Item create / destroy / qty change | Authority inventory revision + ops |
| Loot contents | Authority loot tables (`POST /drops/roll`) |
| Accepted world position | Authority speed / delta checks |
| Trade / GE / shop apply | Economy/Social propose → Authority mutates inventory |
| Local HUD / animation | Client (cosmetic only; not durable) |

**Never persist** client-asserted items, copper, XP, or coordinates without an authority ACK.

## What the client may spoof (honest limits)

The client fully controls its process memory and outbound packets. It can:

- Send fake inventory mutations, drop results, or positions
- Edit local item lists for display
- Speed-hack or teleport in local simulation until corrected
- Replay or delay requests

Authority therefore:

- Rejects stale inventory revisions (`expectedRevision` optimistic concurrency)
- Ignores any client-supplied loot payload (client only sends `lootTableId` + `encounterId`)
- Clamps illegal movement and returns `correctedPosition`
- Deduplicates encounter rolls so the same kill cannot be farmed by replaying

**Not covered (v0):** memory editing detection, packet encryption beyond TLS at the edge, kernel drivers, signature scanning of Skyrim.exe, or perfect lag compensation. Documented as intentional gaps (see ADR 0002).

## Validation pipeline

1. **Ingress** — Gateway proxies `/authority/*` to port `8083`.
2. **Schema** — Zod schemas from `@skyrim-forge/protocol` (`authority.ts`).
3. **Domain checks**
   - Inventory: apply ops against in-memory snapshot; bump revision on success; `409` on revision conflict or illegal ops (over-remove, negative copper).
   - Position: compare proposed `position` + `clientTs` to last accepted pose; reject if speed or step delta exceeds limits; otherwise accept and store.
   - Drops: look up loot table; roll with encounter-seeded RNG; grant via inventory `add` ops; record encounter as consumed.
4. **Response** — Snapshot, validation result, or error body `{ code, message, details? }`.
5. **Downstream** — World presence and economy should treat authority results as source of truth before updating Redis/Postgres.

## Inventory revision protocol

- Each character inventory has a monotonically increasing `revision`.
- Mutators must send `expectedRevision` equal to the last known revision.
- On success: ops applied, `revision += 1`, new snapshot returned.
- On mismatch: `REVISION_CONFLICT` — client must re-fetch `GET /inventory/:characterId` and retry.
- Reasons (`trade` | `shop` | `ge` | `drop` | `quest` | `admin` | `consume`) are audit tags; they do not bypass checks.

## Integration with economy trades / GE

| Flow | Authority role |
|------|----------------|
| Player trade settle | Social locks offers → both sides call `POST /inventory/mutate` with `reason: "trade"` (paired removes/adds + copper) under matching revisions |
| NPC shop buy/sell | Economy prices → mutate with `reason: "shop"` (copper + item ops) |
| Grand Exchange fill | Economy match engine → mutate with `reason: "ge"`; sell listings must remove escrowed instances first |
| Quest / admin grants | Mutate with `reason: "quest"` / `"admin"` after server-side quest verification |

Economy and social services must **not** mint items locally. They compute intents and ask authority to apply them. If either side's revision is stale, the whole settle aborts and retries after refresh.

## Position limits (v0 defaults)

| Constant | Default | Meaning |
|----------|---------|---------|
| `MAX_SPEED_UNITS_PER_SEC` | `600` | Max Euclidean horizontal+vertical speed between accepted updates |
| `MAX_DELTA_UNITS` | `2500` | Hard cap on single-step distance (teleport reject) |
| `MAX_CLOCK_SKEW_MS` | `5000` | Ignore / clamp wildly skewed `clientTs` |

Rejected updates return `accepted: false`, `correctedPosition` (last good pose), and a `reason` code.

## Loot tables (sample)

| ID | Use |
|----|-----|
| `bandit_melee` | Common bandit kill |
| `dragon_boss` | Rare / high-value dragon |
| `alchemy_flask` | Alchemy container / flask chest |

Rolls are server-only. Weights and qty ranges live in `apps/authority`; clients never send granted stacks.

## Endpoints

| Method | Path | Notes |
|--------|------|-------|
| `GET` | `/health` | Liveness |
| `GET` | `/inventory/:characterId` | Snapshot (empty at revision 0 if unset) |
| `POST` | `/inventory/mutate` | Optimistic concurrency mutations |
| `POST` | `/inventory/seed` | Dev-only seed helper |
| `POST` | `/position/validate` | Speed / teleport checks |
| `POST` | `/drops/roll` | Server loot roll + inventory grant |

## Run

```bash
pnpm --filter @skyrim-forge/authority dev
# PORT / AUTHORITY_PORT default 8083
pnpm --filter @skyrim-forge/authority test
```

## Persistence note

v0 uses an **in-memory** store. Production target is Postgres inventory + Redis hot pose (see architecture). Restart clears state.
