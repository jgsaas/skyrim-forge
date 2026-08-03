# SKSE plugin stub

Design notes and a C header (`include/SkyrimForgePlugin.h`) describing how a future Skyrim Script Extender plugin would talk to Forge.

## Honesty

| Item | Status |
|------|--------|
| Compiled `.dll` | **Not shipped** |
| Skyrim.exe injection | **Never performed by this repo** |
| Papyrus scripts / BSA / ESP | **Not included** (no Bethesda assets) |
| TypeScript bridge | `src/native-bridge.ts` — stub implementation |

## Intended hooks (future)

1. SKSE plugin load → open local IPC/WebSocket to Forge client helper
2. Map Forge equal-input actions → game controls (gamepad + MKB)
3. Read pose / cell for authority sync (server still decides)
4. Surface chat phrase wheel without requiring a keyboard

## Building for real (out of scope for v0)

Use a legitimate SSE + SKSE toolchain outside this monorepo. Point the plugin at the `SF_PluginApi` surface documented in the header and the TypeScript `SkyrimForgeNativeBridge` interface.
