# Contributing to Skyrim Forge

Thanks for forging with us. This repo is a multi-agent + human monorepo. Stay inside your ownership tree unless the lead reassigns work.

> **Disclaimer:** Skyrim and related trademarks belong to Bethesda Softworks / ZeniMax.
> This project is an independent fan effort and claims no ownership of Bethesda IP.
> No copyrighted game assets are distributed by this repository.

## Ownership map (summary)

| Agent | Role | Write access |
|-------|------|----------------|
| **1 Lead** | Architecture, gateway, shared packages | `docs/ARCHITECTURE.md`, ADR 0001–0003, `packages/*`, `apps/gateway`, root tooling / compose / workspace |
| **2** | Worlds & hosting | `apps/world-server/**`, `docs/domains/worlds.md` |
| **3** | Mod + launcher + input | `clients/launcher/**`, `clients/mod/**`, `docs/domains/client.md` |
| **4** | Social + economy | `apps/social/**`, `apps/economy/**`, `docs/domains/social-economy.md` |
| **5** | Skills / XP / spells | `apps/skills/**`, `docs/domains/skills.md` |
| **6** | Docs, theme, CONTRIBUTING | Most of `docs/**`, root `README.md`, `CONTRIBUTING.md`, `docs/STYLE.md` |
| **7** | Authority / anti-cheat | `apps/authority/**`, `docs/domains/authority.md` |
| **8** | Accounts + billing | `apps/accounts/**`, `docs/domains/accounts-billing.md` |

Full detail: [docs/AGENT_OWNERSHIP.md](docs/AGENT_OWNERSHIP.md).

**Do not delete** planning notes such as [`SkyrimForge_ideas.txt`](SkyrimForge_ideas.txt). Link and improve; never discard vision sources.

## How agents and humans work

1. Read [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and your ownership brief before editing.
2. Prefer small, reviewable changes inside your tree.
3. Shared wire types live in `@skyrim-forge/protocol`. Propose Zod changes to the lead (or only edit protocol if your brief explicitly allows it).
4. Each package should stay runnable (`pnpm --filter <name> dev` or a documented stub), include a package README, a health endpoint for HTTP services, and Vitest coverage where logic exists.
5. Copy and UI strings follow [docs/STYLE.md](docs/STYLE.md) (Nordic/forge voice, shared disclaimer, currency/tick terms).
6. Humans: open PRs against `main`; agents: write files and leave commits to the lead unless asked to commit.

## Commit style

- Imperative, concise subject (≈50 chars when possible): `add world hop cooldown`, `fix authority position reject`.
- Body optional; use it for *why*, not a file dump.
- One logical change per commit when practical.
- Do not commit secrets (`.env`, credentials, private keys). Use `.env.example` for templates only.

## Branch & push rules

- **Never force-push `main`.**
- Do not rewrite published history on shared branches.
- Do not change git config or skip hooks unless the lead explicitly asks.
- Prefer rebase/merge via normal PR flow; no `--force` to protected branches.

## Local checklist

```bash
pnpm install
docker compose up -d
pnpm db:migrate
pnpm dev
pnpm test
pnpm typecheck
```

## Docs

Index: [docs/README.md](docs/README.md). Style & terminology: [docs/STYLE.md](docs/STYLE.md).
