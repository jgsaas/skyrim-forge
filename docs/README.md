# Documentation index

Skyrim Forge docs hub. Start with architecture, then domain notes owned by each agent.

> **Disclaimer:** Skyrim and related trademarks belong to Bethesda Softworks / ZeniMax.
> This project is an independent fan effort and claims no ownership of Bethesda IP.
> No copyrighted game assets are distributed by this repository.

## Core

| Doc | Description |
|-----|-------------|
| [ARCHITECTURE.md](ARCHITECTURE.md) | Stack, monorepo layout, trust model, world model, stubs |
| [AGENT_OWNERSHIP.md](AGENT_OWNERSHIP.md) | Non-overlapping write ownership for agents |
| [STYLE.md](STYLE.md) | Nordic/forge voice, terminology, disclaimer boilerplate |
| [../README.md](../README.md) | Project vision, status, local run |
| [../CONTRIBUTING.md](../CONTRIBUTING.md) | How to contribute; commit & branch rules |
| [../SkyrimForge_ideas.txt](../SkyrimForge_ideas.txt) | Historical vision source (do not delete) |

## Architecture Decision Records

| ADR | Title |
|-----|--------|
| [0001](ADR/0001-monorepo-and-stack.md) | Monorepo and TypeScript stack |
| [0002](ADR/0002-server-authority.md) | Server authority and trust boundaries |
| [0003](ADR/0003-billing-and-accounts.md) | Accounts and prepaid playtime billing |
| [0004](ADR/0004-docs-process.md) | Documentation process and voice |

## Domain docs

Owned by feature agents; may land as stubs during scaffold.

| Domain | Owner | Path |
|--------|-------|------|
| Worlds & hosting | Agent 2 | [domains/worlds.md](domains/worlds.md) |
| Client (launcher + mod + input) | Agent 3 | [domains/client.md](domains/client.md) |
| Social + economy | Agent 4 | [domains/social-economy.md](domains/social-economy.md) |
| Skills / XP / spells | Agent 5 | [domains/skills.md](domains/skills.md) |
| Authority / anti-cheat | Agent 7 | [domains/authority.md](domains/authority.md) |
| Accounts + billing | Agent 8 | [domains/accounts-billing.md](domains/accounts-billing.md) |

Index: [domains/README.md](domains/README.md).

## Package READMEs (apps & clients)

Service-specific ports and env live next to code (e.g. `apps/gateway/README.md`). Prefer those for runtime details; keep design narrative here.
