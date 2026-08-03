import { DEFAULT_PORTS } from "@skyrim-forge/protocol";
import { envInt, log } from "@skyrim-forge/shared";
import { buildApp } from "./app.js";

const PORT = envInt(
  "ACCOUNTS_PORT",
  Number.parseInt(process.env.PORT ?? "", 10) || DEFAULT_PORTS.accounts,
);

async function main(): Promise<void> {
  const app = await buildApp();
  await app.listen({ port: PORT, host: "0.0.0.0" });
  log("info", "accounts listening", { port: PORT });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
