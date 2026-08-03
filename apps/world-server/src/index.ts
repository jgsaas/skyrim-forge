import { DEFAULT_PORTS } from "@skyrim-forge/protocol";
import { envInt, log } from "@skyrim-forge/shared";
import { buildApp } from "./app.js";
import { tryConnectRedis } from "./redis.js";

const PORT = envInt("WORLD_SERVER_PORT", DEFAULT_PORTS.worldServer);

async function main(): Promise<void> {
  const redis = await tryConnectRedis(process.env.REDIS_URL);
  const app = await buildApp({ redis });

  await app.listen({ port: PORT, host: "0.0.0.0" });
  log("info", "world-server listening", {
    port: PORT,
    redis: Boolean(redis?.isOpen),
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
