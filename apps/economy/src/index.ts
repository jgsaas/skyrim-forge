import { DEFAULT_PORTS } from "@skyrim-forge/protocol";
import { envInt, log } from "@skyrim-forge/shared";
import { buildApp } from "./app.js";

const PORT = envInt("ECONOMY_PORT", DEFAULT_PORTS.economy);

async function main(): Promise<void> {
  const app = await buildApp();
  await app.listen({ port: PORT, host: "0.0.0.0" });
  log("info", "economy listening", { port: PORT });
}

const isDirect =
  process.argv[1] &&
  (process.argv[1].endsWith("index.ts") || process.argv[1].endsWith("index.js"));

if (isDirect) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

export { buildApp } from "./app.js";
export {
  EconomyStore,
  defaultShops,
  priceFromBps,
  basePrice,
  shopAcceptsItem,
  ITEM_BASE_PRICE_COPPER,
} from "./store.js";
