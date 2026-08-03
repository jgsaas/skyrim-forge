# Domain: Client (launcher + mod + input)

> Owner: Agent 3 — `clients/launcher/**`, `clients/mod/**`, this doc.
>
> **Disclaimer:** Skyrim® and related trademarks belong to Bethesda Softworks / ZeniMax.
> Independent fan effort; no Bethesda IP claimed; no copyrighted game assets.

## Architecture

```
┌─────────────────────────────┐
│  @skyrim-forge/launcher     │  Node HTTP + HTML UI (Electron-ready later)
│  login · playtime · install │
└──────────────┬──────────────┘
               │ HTTP stub fetch
               ▼
┌─────────────────────────────┐
│  Gateway :8080              │  /accounts → accounts service
└──────────────┬──────────────┘
               │
               ▼
┌─────────────────────────────┐     filesystem copy
│  @skyrim-forge/mod          │◄──────────────────── launcher install
│  dist-package / input / SKSE│
└──────────────┬──────────────┘
               │ native bridge (STUB)
               ▼
        Skyrim SE + SKSE   ← not performed in v0
```

### Launcher ↔ gateway

- Login: `POST {GATEWAY_URL}/accounts/login` with `{ email, password }`.
- Account summary drives playtime/credits UI (`remainingTicks`, `creditCents`).
- Billing constants come from `@skyrim-forge/protocol` (`BILLING`: 6-minute ticks, $0.10/h).
- If the gateway is down, the launcher may return an **offline stub** session for UX (`LAUNCHER_OFFLINE_STUB`).

### Launcher ↔ mod

- Install flow copies `clients/mod/dist-package` to a user-chosen directory (default `.forge-install`).
- Writes `.skyrim-forge-installed` marker JSON.
- Does **not** register SKSE plugins with the game or modify Steam libraries beyond the chosen destination.

### Mod ↔ game (future)

- TypeScript `SkyrimForgeNativeBridge` + C header `SF_PluginApi` document the attach/inject/pose hooks.
- Real DLL build stays out of this monorepo.

## Steam support notes

| Method | Behavior in v0 |
|--------|----------------|
| Windows registry | **Stub** — injectable `registryQuery()`; no real Win32 registry API |
| Common paths | Checked (`Program Files\Steam`, `SteamLibrary`, `~/.steam`, etc.) |
| Override | `LAUNCHER_STEAM_ROOT` / `overrideRoot` for CI and local overrides |
| Launch game | **Not implemented** — no process spawn of Skyrim.exe |

Detection is intentionally mockable for tests (`pathExists`, `registryQuery`).

## Input parity policy

**Rule:** No keyboard-only (or mouse-only exclusive) Forge features. Every `ForgeAction` must have non-empty primary bindings for:

1. `mkb` — keyboard + mouse  
2. `xbox` — Xbox-class gamepad  
3. `playstation` — DualShock / DualSense-class labels  

Enforcement: `checkBindingParity()` / `assertBindingParity()` in `@skyrim-forge/mod` (Vitest).

Social without a keyboard: controllers use `CHAT_BOILERPLATE_PHRASES` and send `boilerplateId` on chat requests (protocol field reserved for Agent 4 social).

## Package manager layout

Both packages are pnpm workspace members under `clients/*`:

- `@skyrim-forge/launcher`
- `@skyrim-forge/mod`

## Stub honesty summary

| Area | Stubbed? |
|------|----------|
| Electron packaging | Yes — lightweight Node+HTML instead |
| SKSE / Skyrim.exe injection | Yes — interfaces only |
| Vortex FOMOD | Manifest + ModuleConfig stubs; no game assets |
| Steam registry | Yes — mockable |
| Live auth | Depends on accounts/gateway; offline stub optional |

## Run

```bash
pnpm --filter @skyrim-forge/mod sync-package
pnpm --filter @skyrim-forge/launcher dev
# → http://127.0.0.1:5173
```
