# Gateway

Edge HTTP entry for Skyrim Forge. Proxies `/accounts`, `/worlds`, `/authority`, `/social`, `/economy`, `/skills` to upstream services.

## Run

```bash
pnpm --filter @skyrim-forge/gateway dev
```

Default port: `8080` (`GATEWAY_PORT`).
