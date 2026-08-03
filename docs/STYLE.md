# Skyrim Forge — style & voice

Tone for docs, UI copy, launcher strings, and chat boilerplate. Keep the forge warm; keep the rules clear.

## Trademark disclaimer (boilerplate)

Use this short blurb on root docs, About/legal surfaces, and any public-facing README. Prefer the three-line block; the one-liner is for tight UI footers.

**Standard (docs / About):**

> **Disclaimer:** Skyrim and related trademarks belong to Bethesda Softworks / ZeniMax.
> This project is an independent fan effort and claims no ownership of Bethesda IP.
> No copyrighted game assets are distributed by this repository.

**Short (UI footer / splash):**

> Independent fan project. Skyrim™ belongs to Bethesda Softworks / ZeniMax. No official affiliation. No game assets shipped here.

Do not imply endorsement, official partnership, or redistribution rights. Never ship Bethesda binaries, BSA/BA2 assets, or cracked keys from this repo.

## Voice

- **Nordic / forge:** steel, hearths, roads between worlds — measured, not meme-heavy.
- Prefer concrete verbs: *hop*, *strike*, *bind*, *ledger*, *ack*.
- Avoid corporate filler (“synergy”, “delightful experience”) and parody lore dumps.
- Controller and MKB copy must describe the *same* actions; no keyboard-only power features in product text.
- Honesty over hype: label stubs as stubs (SKSE, Discord voice, live payments).

**Good:** “World full — try another realm, or wait for a hearth to free.”  
**Bad:** “Oopsie! Our awesome multiplayer cloud couldn’t find you a server 😅”

## Terminology

| Term | Meaning | Notes |
|------|---------|--------|
| **world** | Parallel instance of the shared map set | Soft capacity ~1500; ~20 worlds in design |
| **hop** | Move character between worlds | Subject to cooldown, capacity, playtime |
| **tick** | Billing unit = **6 minutes** | $0.10/hour ⇒ **$0.01 per tick** |
| **copper** | Smallest currency integer | Wire/storage unit; avoid floats |
| **septim** | Display currency | **1 septim = 100 copper** |
| **character** | Playable avatar | **One character per account** |
| **authority** | Server validation path | Client requests; server decides |
| **Grand Exchange (GE)** | Player auction / exchange | Distinct from NPC shop rates |
| **credits** | Prepaid playtime balance | Tops up ticks; mock provider in v0 |

### Currency display

- Persist and transmit **copper** (integers only).
- Show players **septims** (and copper remainder when useful): e.g. `12s 34c` or `12.34` septims if the UI needs decimals — still back by integer copper.
- Never say “gold” as the canonical unit in Forge UI; lore may mention coin, but ledger terms are copper/septim.

### Playtime

- Bill in **ticks** (6 minutes). Copy may say “six-minute ticks” once, then “ticks”.
- Gateway/gameplay should treat remaining ticks below 1 as not joinable (grace rules per accounts ADR).

## Docs conventions

- Link [`SkyrimForge_ideas.txt`](../SkyrimForge_ideas.txt) as the historical vision source; do not delete it.
- Domain details live under [`docs/domains/`](domains/README.md); architecture and ADRs under [`docs/`](README.md).
- Prefer absolute clarity on stubs: “API contract only”, “mock provider”, “scaffold”.
- Keep ADRs short: Context → Decision → Consequences.

## Accessibility & input copy

- Name buttons by action (“Trade”, “Hop world”), not device (“Press A”).
- When a prompt must mention a control, give **both** gamepad and MKB bindings.
- Chat boilerplate for controllers should mirror text-chat intent, not a reduced feature set.

## Checklist for new copy

1. Disclaimer present on public/legal surfaces?
2. Terms match the table (world, tick, copper, septim)?
3. Stub honesty where the feature is incomplete?
4. Equal input language for gamepad and MKB?
