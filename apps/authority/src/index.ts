import { DEFAULT_PORTS } from "@skyrim-forge/protocol";
import { envInt, log } from "@skyrim-forge/shared";
import { buildApp } from "./app.js";

const PORT = envInt("AUTHORITY_PORT", envInt("PORT", DEFAULT_PORTS.authority));

async function main(): Promise<void> {
  const app = await buildApp();
  await app.listen({ port: PORT, host: "0.0.0.0" });
  log("info", "authority listening", { port: PORT });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
