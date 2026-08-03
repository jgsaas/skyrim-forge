# @skyrim-forge/skills

Authoritative XP, skill state, and spell/enchant validation hooks for Skyrim Forge.

## Port

| Env | Default |
|-----|---------|
| `PORT` | `8086` (`DEFAULT_PORTS.skills`) |

## Scripts

```bash
pnpm --filter @skyrim-forge/skills dev
pnpm --filter @skyrim-forge/skills test
pnpm --filter @skyrim-forge/skills build
pnpm --filter @skyrim-forge/skills typecheck
```

## Endpoints

| Method | Path | Purpose |
|--------|------|---------|
| `GET` | `/health` | Liveness |
| `GET` | `/skills/:characterId` | All skill states (lazy-init at level 1) |
| `POST` | `/skills/award-xp` | Server-side XP award |
| `POST` | `/skills/spells/cast` | Validate spell cast + award school XP |
| `POST` | `/skills/enchant` | Validate enchant request + award Enchanting XP |

### Award XP body

```json
{
  "characterId": "<uuid>",
  "skillId": "destruction",
  "baseXp": 50,
  "source": "combat",
  "contextId": "optional"
}
```

`source` ∈ `combat | craft | gather | spell | enchant | quest | admin`.

## XP curve (OSRS-inspired)

Cumulative XP to reach level `L` (level 1 = 0):

```
xpForLevel(L) = floor( Σ_{i=1}^{L-1} floor(i + 300 × 2^(i/7)) / 4 )
```

| Level | XP |
|------:|---:|
| 1 | 0 |
| 2 | 83 |
| 10 | 1,154 |
| 50 | 101,333 |
| 92 | 6,517,253 |
| 99 | 13,034,431 |

`levelForXp(xp)` returns the highest level whose threshold is ≤ `xp` (clamped 1–99).

## Persistence

v0 uses an **in-memory** `SkillStore`. Process restart loses state. Postgres wiring is deferred to shared `packages/db`.

## Stub honesty

- Spell **effect** resolution (damage, heal, summon) is stubbed — server ACKs + awards XP only.
- Enchant **item mutation** is stubbed — Inventory/authority own the real apply; skills only gates level + awards Enchanting XP.
- Spell/enchant catalogs are partial editor-ID stubs, not the full CK dump.

See `docs/domains/skills.md` for the native Skyrim mapping model.
