# Agent ownership map

Non-overlapping file ownership for parallel work. **Do not edit outside your tree** unless the lead reassigns.

| Agent | Role | Owns (write) |
|-------|------|----------------|
| **1 Lead** | Architecture, integration, gateway, shared packages | `docs/ARCHITECTURE.md`, `docs/ADR/0001*`, `docs/ADR/0002*`, `docs/ADR/0003*`, `packages/protocol`, `packages/shared`, `packages/db`, `apps/gateway`, root `package.json`, `pnpm-workspace.yaml`, `docker-compose.yml`, `.env.example`, integration scripts |
| **2** | Worlds & hosting | `apps/world-server/**`, `docs/domains/worlds.md` |
| **3** | Mod + launcher + input | `clients/launcher/**`, `clients/mod/**`, `docs/domains/client.md` |
| **4** | Social + economy (player + NPC + GE) | `apps/social/**`, `apps/economy/**`, `docs/domains/social-economy.md` |
| **5** | Skills / XP / spells | `apps/skills/**`, `docs/domains/skills.md` |
| **6** | Docs, theme, CONTRIBUTING | `docs/**` (except lead ADRs above unless coordinating), root `README.md`, `CONTRIBUTING.md`, `docs/STYLE.md` — may improve vision docs; do not delete `SkyrimForge_ideas.txt` |
| **7** | Authority / anti-cheat | `apps/authority/**`, `docs/domains/authority.md` |
| **8** | Accounts + billing | `apps/accounts/**`, `docs/domains/accounts-billing.md` |

## Shared contracts

All agents **consume** `@skyrim-forge/protocol` and `@skyrim-forge/shared`. If you need a new wire type, propose the Zod schema change to the lead (or add under `packages/protocol` only if explicitly allowed in your brief).

## Quality bar

Each owned package must include:

1. Runnable `pnpm --filter <name> dev` (or documented stub entry)
2. Package `README.md` with ports, env, stub honesty
3. At least one Vitest test where logic exists
4. Health endpoint `GET /health` for HTTP services
