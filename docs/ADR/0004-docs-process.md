# ADR 0004: Documentation process and voice

## Status

Accepted

## Context

Parallel agents and humans need a single place for vision, ownership, terminology, and legal disclaimer copy. Planning notes (`SkyrimForge_ideas.txt`) must remain as a historical source while root README and `docs/` stay current.

## Decision

- Root `README.md` carries vision, status (**v0 platform scaffold**), monorepo map, and local run steps; it links architecture and ideas notes.
- `docs/README.md` indexes architecture, ADRs, domain docs, and contributing/style guides.
- `docs/STYLE.md` owns Nordic/forge voice, terminology (world, tick, copper, septim), and the shared trademark disclaimer boilerplate.
- Domain detail lives under `docs/domains/` with ownership matching feature agents; Agent 6 maintains the index, not feature domain content.
- ADR 0001–0003 remain lead-owned; later ADRs may cover process (this document) or coordinated cross-cutting decisions.
- Do not delete planning notes; improve and link them.

## Consequences

- Consistent disclaimer and currency language across docs/UI copy
- Clear “where to write” for agents without rewriting lead architecture ADRs
- Vision tone preserved from early notes into polished README
