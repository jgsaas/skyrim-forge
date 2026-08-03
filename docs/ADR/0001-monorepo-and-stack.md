# ADR 0001: Monorepo and TypeScript stack

## Status

Accepted

## Context

Skyrim Forge needs many cooperating services (worlds, authority, accounts, social, economy, skills) plus launcher/mod clients. We need shared contracts and a locally runnable v0.

## Decision

- Single pnpm monorepo with TypeScript Node 20+ services
- Zod-validated protocol package as the source of truth for wire types
- PostgreSQL + Redis via Docker Compose for local persistence
- Fastify for HTTP/WS services
- Electron launcher scaffold; SKSE-oriented mod stubs (no game assets)

## Consequences

- Fast shared-type iteration across agents
- Native Skyrim work stays stubbed behind clear interfaces
- Production regional hosting is designed but not deployed in v0
