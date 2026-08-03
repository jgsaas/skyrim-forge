# @skyrim-forge/launcher

Custom launcher for Skyrim Forge: account login UI, Steam path detection stub, and mod package install flow.

> **Disclaimer:** Skyrim® and related trademarks belong to Bethesda Softworks / ZeniMax.
> This project is an independent fan effort and claims no ownership of Bethesda IP.
> No copyrighted game assets are distributed.

## Run

From the monorepo root (after `pnpm install`):

```bash
pnpm --filter @skyrim-forge/launcher dev
```

Open [http://127.0.0.1:5173](http://127.0.0.1:5173).

Optional env:

| Variable | Default | Purpose |
|----------|---------|---------|
| `LAUNCHER_PORT` | `5173` | Local UI server |
| `GATEWAY_URL` | `http://127.0.0.1:8080` | Gateway for `/accounts` |
| `LAUNCHER_STEAM_ROOT` | _(unset)_ | Force Steam root for detection |
| `LAUNCHER_INSTALL_DIR` | `.forge-install` under cwd | Default mod copy destination |
| `LAUNCHER_OFFLINE_STUB` | enabled | If gateway is down, login returns a local stub account |

## What it does

1. **Login** — `POST` to gateway `/accounts/login` (falls back to offline stub when unreachable).
2. **Playtime / credits** — displays remaining 6-minute ticks and credit cents from the account summary.
3. **Steam detect** — walks common Steam paths; Windows registry is a **mockable stub** (`registryQuery`), not a real registry reader.
4. **Mod install** — copies `clients/mod/dist-package` into a destination folder and writes a `.skyrim-forge-installed` marker.

## Stub honesty

| Capability | Status |
|------------|--------|
| Electron shell | **Not bundled** — v0 uses a lightweight Node HTTP server + static HTML UI (architecture allows Electron later) |
| Skyrim.exe launch / injection | **Stubbed** — never performed |
| SKSE plugin registration | **Stubbed** — file copy only |
| Real Windows Steam registry | **Stubbed** — injectable `registryQuery` + common paths |
| Live payments | **N/A** — accounts service owns billing; launcher only displays credit/ticks |

## Tests

```bash
pnpm --filter @skyrim-forge/launcher test
```
