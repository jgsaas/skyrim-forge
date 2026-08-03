# Social + Economy domain

Owned by Agent 4 (`apps/social`, `apps/economy`). Wire types live in `@skyrim-forge/protocol` (`social.ts`, `economy.ts`).

## Philosophy: controlled economy

Skyrim Forge is **not** a free-float player-driven inflation sandbox. NPC shops are the floor/ceiling:

- Each shop has a **specialization** and fixed **buy/sell rates in basis points** against a server catalog base price (integer copper).
- **General stores** accept every category but buy from players at a steep discount (default ~30% of base) so specialists remain the rational sell target for gear/alchemy/magic.
- Specialists pay better for in-category goods and charge a premium to sell stock.
- Player-to-player value discovery happens on the **Grand Exchange** and direct **trades**, but durable item/copper movement always goes through **authority** (`reason: shop | ge | trade`).

Shopkeepers (and most city humanoids) are **protected** — no damage in PvE/PvP. That protection is a combat/world rule; the economy service only documents the constraint and exposes shop APIs.

## Currency

All money is integer **copper**. `1 septim = 100 copper`. No floats on the wire.

## Chat channels and ranges

| Channel | Intent | Range / audience (design) |
|---------|--------|---------------------------|
| `whisper` | Private | Requires `toCharacterId`; ~3 m voice analogue |
| `local` | Nearby | ~20 m / same cell cluster |
| `yell` | Loud local | ~60 m |
| `guild` | Guild members | Membership-gated; no spatial limit |
| `world` | Current world instance | Soft capacity world (`world-01`…`world-20`) |
| `system` | Server notices | Read-only to players |

Text chat in v0 is stored/served by `apps/social`. **Spatial filtering** (who receives `local`/`yell`) is a gateway + world-presence concern — social validates channel rules and membership, not XYZ distance.

**Controller parity:** `boilerplateId` maps to fixed phrases (`GET /chat/boilerplate`) so gamepad users get the same chat actions as MKB without a software keyboard.

## Guilds

Lightweight roster + name uniqueness in-process. Guild chat uses channel `guild` with `guildId`. No bank/permissions tree in v0.

## Player trading

Flow: `open` → `offer` (either side; resets ready) → `ready` (both) → **`locked`**.

While locked, social returns an `authorityHook` describing inventory ops. **Authority must apply** mutations with `reason: "trade"`. Social does **not** auto-complete; `completed` is reserved for a future orchestrated ACK after successful mutate.

## Grand Exchange locations (design)

GE is a **player order book**, not an NPC shop. Planned world anchors (one booth per major hub, shared order book per world or global — TBD with worlds agent):

| Region | Suggested booth |
|--------|-----------------|
| Whiterun | Plains District market |
| Riften | Bee and Barb plaza |
| Solitude | Winking Skeever courtyard |
| Windhelm | Stone Quarter stalls |
| Markarth | Market district |
| Winterhold | College courtyard (magic-heavy listings UX) |

v0 API has no location gate yet; clients may open GE UI from these landmarks later. Listings are copper-priced buy/sell with a simple price-time match engine.

## Discord voice attenuation stub

`POST /voice/session` returns a `sessionToken` and `rangeMeters`:

| Range | Meters |
|-------|--------|
| `whisper` | 3 |
| `local` | 20 |
| `yell` | 60 |

No Discord SDK is linked. A future client binds Discord voice to Forge presence and attenuates by distance vs the chosen range. API contract only.

## Service ports

| Service | Default port |
|---------|--------------|
| social | 8084 |
| economy | 8085 |

Gateway proxies `/social/*` and `/economy/*` to these upstreams.

## Integration summary (authority)

| Event | Service | Authority `reason` |
|-------|---------|-------------------|
| Trade locked | social | `trade` |
| Shop buy/sell | economy | `shop` |
| GE fill (and future escrow) | economy | `ge` |

Do not mint items or copper in social/economy. Quote, match, and lock — then hand off.
