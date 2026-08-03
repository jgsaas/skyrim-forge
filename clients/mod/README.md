# @skyrim-forge/mod

Mod packaging stubs, SKSE-oriented native bridge interface, and the **equal gamepad / MKB input contract** for Skyrim Forge.

> **Disclaimer:** Skyrim® and related trademarks belong to Bethesda Softworks / ZeniMax.
> This project is an independent fan effort and claims no ownership of Bethesda IP.
> No copyrighted game assets are distributed.

## Layout

| Path | Purpose |
|------|---------|
| `src/input/` | Actions, bindings, parity checker, controller chat phrases |
| `src/native-bridge.ts` | TypeScript SKSE bridge contract + stub |
| `skse/` | C header + design notes (no compiled DLL) |
| `package/` | Vortex / FOMOD-friendly source tree |
| `dist-package/` | Synced copy for `@skyrim-forge/launcher` install |

## Scripts

```bash
pnpm --filter @skyrim-forge/mod sync-package   # refresh dist-package/
pnpm --filter @skyrim-forge/mod build
pnpm --filter @skyrim-forge/mod test
pnpm --filter @skyrim-forge/mod dev            # sync + tsc --watch
```

## Equal input policy

Every `ForgeAction` has primary bindings for **mkb**, **xbox**, and **playstation**. There are no keyboard-only features. Chat uses a controller phrase wheel (`CHAT_BOILERPLATE_PHRASES`) with `boilerplateId` for Agent 4 social.

Parity is enforced in tests via `checkBindingParity()`.

## Stub honesty

- No Skyrim.exe injection, no piracy tooling, no Bethesda assets
- SKSE plugin is a header + README only
- `StubNativeBridge` never attaches to a real game process
