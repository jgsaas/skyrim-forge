# Domain: Skills / XP / Spells

Server-authoritative skill progression for Skyrim Forge. Owned by Agent 5 (`apps/skills`).

## Trust boundary

Clients (Skyrim + Forge mod) may **request** casts, enchants, and report combat events. The skills service decides:

1. Whether the action is valid (known editor ID, skill gates).
2. How much XP is awarded.
3. What the resulting skill levels are.

Clients never persist XP locally without a server ACK.

## XP model

OSRS-style exponential curve, levels **1–99**:

```
xpForLevel(L) = floor( Σ_{i=1}^{L-1} floor(i + 300 × 2^(i/7)) / 4 )
```

All 18 `SkillIdSchema` skills initialize at level 1 / 0 XP. See `apps/skills/README.md` for the reference table.

## Native Skyrim spells → server validation

| Layer | Responsibility |
|-------|----------------|
| **Client (visual stub)** | Play cast animation, VFX, projectile, hit FX from native spell forms |
| **Client (request)** | `POST /skills/spells/cast` with `spellEditorId` (+ optional `targetId`) |
| **Skills service** | Lookup editor ID in stub catalog; map to magic school (`destruction`, `restoration`, …); award `baseXp`; return ACK |
| **Not yet** | Magicka drain enforcement, LOS/range checks, damage numbers, dual-cast multipliers |

### Mapping rule

Creation Kit **editor IDs** (e.g. `Firebolt`, `Oakflesh`) are the wire identifiers. The server catalog maps each ID → `{ skillId, baseXp, magickaCost }`. Unknown IDs → `404 UNKNOWN_SPELL`.

Effect resolution remains a **client-visual stub**: after ACK, the mod may apply native Papyrus/SKSE visuals, but combat outcomes that affect inventory/HP must eventually be co-validated by authority.

## Native enchantments → server validation

| Layer | Responsibility |
|-------|----------------|
| **Client (visual stub)** | Enchanting UI, soul-gem consume FX, item glow |
| **Client (request)** | `POST /skills/enchant` with item + soul gem instance UUIDs + `enchantmentEditorId` |
| **Skills service** | Catalog lookup; Enchanting level gate; award Enchanting XP; ACK |
| **Authority / inventory** | Real item mutation, soul-gem consumption (not owned here) |

Unknown enchantment IDs → `404 UNKNOWN_ENCHANTMENT`. Insufficient Enchanting level → `403 ENCHANT_LEVEL_TOO_LOW`.

## What remains client-visual stub

- Spell projectiles, hit detection presentation, dual casting camera
- Enchant table UI and post-enchant mesh/shader updates
- Skill-up fanfare / UI meters (driven by ACK payloads)
- Full CK spell/enchant dumps (v0 uses a curated stub catalog)

## Related packages

- `@skyrim-forge/protocol` — `SkillIdSchema`, award/cast/enchant request schemas
- `@skyrim-forge/shared` — env helpers, `ForgeError`
- Gateway proxies `/skills/*` to this service (`DEFAULT_PORTS.skills` = 8086)
