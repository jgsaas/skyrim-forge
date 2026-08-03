/**
 * SkyrimForgePlugin.h — SKSE plugin stub header
 *
 * This is a design-notes stub for a future SKSE (Skyrim Script Extender)
 * plugin. It does NOT contain game code, assets, or injection tooling.
 *
 * Real SKSE development requires:
 *   - A legitimate Skyrim Special Edition install owned by the user
 *   - SKSE build environment and CommonLibSSE (or equivalent)
 *   - Separate, out-of-repo native build pipeline
 *
 * Nothing in this repository performs Skyrim.exe injection.
 */

#pragma once

#ifdef __cplusplus
extern "C" {
#endif

#define SKYRIM_FORGE_PLUGIN_VERSION_MAJOR 0
#define SKYRIM_FORGE_PLUGIN_VERSION_MINOR 1
#define SKYRIM_FORGE_PLUGIN_VERSION_PATCH 0

/** Opaque handle for a Forge bridge session (stub). */
typedef struct SF_BridgeSession SF_BridgeSession;

typedef enum SF_ConnectionState {
  SF_DISCONNECTED = 0,
  SF_CONNECTING = 1,
  SF_CONNECTED = 2,
  SF_STUB = 3
} SF_ConnectionState;

/**
 * Documented entry points the real DLL would export.
 * Implementations are not shipped in this monorepo.
 */
typedef struct SF_PluginApi {
  const char* (*get_version)(void);
  SF_ConnectionState (*get_state)(SF_BridgeSession*);
  int (*attach)(SF_BridgeSession** out_session);
  void (*detach)(SF_BridgeSession* session);
  /** Forward a logical Forge action id (UTF-8) — no-op in stub builds. */
  void (*inject_action)(SF_BridgeSession* session, const char* action_id, int pressed);
} SF_PluginApi;

#ifdef __cplusplus
}
#endif
