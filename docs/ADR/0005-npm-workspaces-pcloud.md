# ADR 0005: npm workspaces on pCloud (Windows)

## Status

Accepted

## Context

The monorepo originally targeted pnpm workspaces (see ADR 0001). On Windows, when the repo lives under a **pCloud**-synced path, pnpm’s install path relies on symlink and rename operations that fail or flake. That blocks local bootstrap for the primary development machine layout used by this project.

## Decision

- Use **npm workspaces** as the primary package manager path (`"workspaces"` in root `package.json`, `*` deps / workspace protocol as configured by the lead).
- Document root scripts as: `npm install`, `npm run bootstrap`, `docker compose up -d`, `npm run db:migrate`, `npm test`, `npm run smoke`.
- Keep **pnpm as an optional alternative** for environments where symlink-friendly installs work (non–pCloud paths, Linux/macOS CI, etc.).
- Prefer documenting npm `-w` / `--workspaces` filters over `pnpm --filter` in contributor-facing runbooks.

## Consequences

- Reliable installs on pCloud + Windows
- Slightly weaker install isolation than pnpm’s default strictness; still acceptable for v0 scaffold
- ADR 0001’s “pnpm monorepo” wording is superseded for the **default** local path; stack (TypeScript, Zod, Postgres/Redis, Fastify) is unchanged
- Agents and humans should follow root README / CONTRIBUTING npm-first steps unless they knowingly opt into pnpm
