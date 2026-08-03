# Skyrim Forge — Agent Authority

## Permissions (user-granted)

Cursor and **Agent 1** have **full** command, shell, and run permissions for this project, including:

- Unrestricted CLI approval mode (`approvalMode: unrestricted`)
- Full shell / PowerShell / command-prompt execution (prefer `required_permissions: ["all"]` on this pCloud workspace)
- Network, package installs, docker, git, and GitHub (`jgsaas/skyrim-forge`)
- MCP tools needed for coordination

## Agent 1 — Lead

Agent 1 has **full authority** to:

- Plan architecture and change task scope
- **Spawn, resume, reassign, and stop** Task subagents (Agents 2–8) freely
- Coordinate parallel workstreams and resolve ownership conflicts
- Commit and push cohesive milestones to the GitHub repo

Subagents inherit the same run permissions and should not wait for the user to approve routine shell/MCP/fetch calls.

## Roster

| Agent | Domain |
|-------|--------|
| 1 | Lead / coordination |
| 2 | Server & worlds |
| 3 | Mod, launcher, Steam, input |
| 4 | Trading, chat, Grand Exchange, NPC economy |
| 5 | Skilling |
| 6 | Git, READMEs, docs, theme consistency |
| 7 | Server authority & anti-cheat |
| 8 | Accounts, payment, usage tracking |

## IDE Run Mode

For zero approval prompts in the desktop agent, set **Cursor Settings → Agents → Approvals & Execution → Run Everything**.

## Cursor Cloud specific instructions

Durable, non-obvious notes for working in this monorepo (standard commands live in `README.md` / `CONTRIBUTING.md`).

### Package manager & workspace

- This is a **pnpm** workspace (Node 20+; VM uses Node 22 + pnpm 9.15 via corepack). Workspace packages are defined in `pnpm-workspace.yaml` (`apps/*`, `packages/*`, `clients/*`). Sub-packages use the `workspace:*` protocol, so pnpm is required — do not use npm.
- A stale `package-lock.json` from an earlier npm-workspaces experiment (see ADR 0005) is still committed but is **not** the source of truth. Ignore it; `package.json` has no `workspaces` field, so npm will not resolve the workspace deps. Use `pnpm install`.

### Services (all v0, TypeScript + Fastify)

- 7 HTTP services: `gateway` (8080, proxies to the rest), `accounts` (8081), `world-server` (8082), `authority` (8083), `social` (8084), `economy` (8085), `skills` (8086). Plus the `launcher` client web UI (5173) and shared `packages/*`.
- **No external infra is required for v0.** `accounts` uses an in-memory store; `world-server` treats Redis as optional and logs `redis:false` before falling back to in-memory. Postgres/Redis (via `docker compose up -d`) and `pnpm db:migrate` are only needed if you specifically work on `packages/db`; nothing else consumes it.

### Running & smoke-testing

- `pnpm dev` starts the 7 apps + 3 packages in watch mode, but it filters `./apps/*` and `./packages/*` only — it does **not** start the launcher. Start that separately: `pnpm --filter @skyrim-forge/launcher dev` (serves the UI at `http://127.0.0.1:5173`).
- After `pnpm dev`, run `node scripts/smoke.mjs` to check `/health` on all 7 services.
- Dev/run uses `tsx` (and tests use `vitest`), which transpile **without** type-checking — so services run even when `tsc` typecheck/build fails (see known defects below).

### Testing gotcha

- Root `pnpm test` (`pnpm -r run test`) fails spuriously: several packages (e.g. `packages/shared`, `apps/gateway`) have no test files and `vitest run` exits non-zero on "No test files found". To run the whole suite reliably use: `pnpm -r --no-bail exec vitest run --passWithNoTests`.

### Known PRE-EXISTING defects (not environment issues)

These are scaffold bugs in application code, owned by the respective domain agents — fix in their trees, not as part of environment setup:

- `apps/economy` (Agent 4): `@skyrim-forge/protocol` exports `ShopSpecializationSchema` but no `ShopSpecialization` type, which `apps/economy/src/store.ts` imports → `tsc` build/typecheck of economy fails. Runtime is unaffected.
- `apps/authority` (Agent 7): two `tsc` errors in `src/app.ts` (untyped Fastify route `params`, and a cast to `AuthorityApp` missing decorated `inventory`/`positions`/`drops`) → build/typecheck fails. Runtime is unaffected.
- `apps/skills` (Agent 5): 2 failing unit tests in `src/xp-curve.test.ts` — `levelForXp` is off-by-one at an OSRS table boundary (e.g. xp 7839 returns 24, expected 25).
- Launcher gateway login (Agent 3/8): `accounts` returns tokens flat (`{account, accessToken, refreshToken, ...}`) but `clients/launcher/src/accounts-client.ts` expects them nested under `tokens`, so its Zod parse throws and the launcher UI always falls back to the **offline stub** even when the gateway is up. Backend register/login themselves work correctly (verify via `POST http://127.0.0.1:8080/accounts/register`).

### Env file

- Copying env is optional: services read config via defaults that match `.env.example`. If you want overrides, `cp .env.example .env` (or run `node scripts/bootstrap.mjs`).
