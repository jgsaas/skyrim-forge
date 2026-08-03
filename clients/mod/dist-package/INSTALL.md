# Manual / Vortex install notes

## Zip layout (Vortex-friendly)

```
SkyrimForge-0.1.0/
  manifest.json
  fomod/
    info.xml
    ModuleConfig.xml
  Data/
    SkyrimForge/
      README.txt
  SKSE/
    Plugins/
      README.txt          # placeholder — no DLL in v0
```

## Manual install

1. Own a legitimate Skyrim Special Edition copy.
2. Install SKSE separately from the official SKSE site.
3. Copy `Data/SkyrimForge` into your game `Data` folder (or use the launcher stub copy into a staging dir).
4. Do **not** expect a working `.dll` from this repo yet.

## Launcher path

`@skyrim-forge/launcher` copies `clients/mod/dist-package` (synced from `package/`) into a user-chosen destination. That is a filesystem copy only.
