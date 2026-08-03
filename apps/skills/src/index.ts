import Fastify from "fastify";
import cors from "@fastify/cors";
import { DEFAULT_PORTS } from "@skyrim-forge/protocol";
import { envInt, log } from "@skyrim-forge/shared";
import { SkillStore } from "./store.js";
import { registerRoutes } from "./routes.js";

const PORT = envInt("PORT", DEFAULT_PORTS.skills);

export async function buildApp(store = new SkillStore()) {
  const app = Fastify({ logger: false });
  await app.register(cors, { origin: true });
  registerRoutes(app, store);
  return { app, store };
}

async function main(): Promise<void> {
  const { app } = await buildApp();
  await app.listen({ port: PORT, host: "0.0.0.0" });
  log("info", "skills listening", { port: PORT });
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
