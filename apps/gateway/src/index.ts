import Fastify from "fastify";
import cors from "@fastify/cors";
import { request as undiciRequest } from "undici";
import { DEFAULT_PORTS } from "@skyrim-forge/protocol";
import { envInt, envString, log } from "@skyrim-forge/shared";

const PORT = envInt("GATEWAY_PORT", DEFAULT_PORTS.gateway);

const upstream = {
  accounts: envString("ACCOUNTS_URL", `http://127.0.0.1:${DEFAULT_PORTS.accounts}`),
  worlds: envString("WORLD_SERVER_URL", `http://127.0.0.1:${DEFAULT_PORTS.worldServer}`),
  authority: envString("AUTHORITY_URL", `http://127.0.0.1:${DEFAULT_PORTS.authority}`),
  social: envString("SOCIAL_URL", `http://127.0.0.1:${DEFAULT_PORTS.social}`),
  economy: envString("ECONOMY_URL", `http://127.0.0.1:${DEFAULT_PORTS.economy}`),
  skills: envString("SKILLS_URL", `http://127.0.0.1:${DEFAULT_PORTS.skills}`),
};

const routes: Array<{ prefix: string; target: keyof typeof upstream }> = [
  { prefix: "/accounts", target: "accounts" },
  { prefix: "/worlds", target: "worlds" },
  { prefix: "/authority", target: "authority" },
  { prefix: "/social", target: "social" },
  { prefix: "/economy", target: "economy" },
  { prefix: "/skills", target: "skills" },
];

async function proxy(
  base: string,
  reqUrl: string,
  method: string,
  headers: Record<string, string | string[] | undefined>,
  body?: string,
): Promise<{ statusCode: number; body: string; contentType: string }> {
  const url = new URL(reqUrl, "http://gateway.local");
  const target = `${base}${url.pathname}${url.search}`;
  const res = await undiciRequest(target, {
    method,
    headers: {
      "content-type": String(headers["content-type"] ?? "application/json"),
      authorization: headers.authorization
        ? String(headers.authorization)
        : "",
    },
    body: method === "GET" || method === "HEAD" ? undefined : body,
  });
  const text = await res.body.text();
  return {
    statusCode: res.statusCode,
    body: text,
    contentType: String(res.headers["content-type"] ?? "application/json"),
  };
}

async function main(): Promise<void> {
  const app = Fastify({ logger: false });
  await app.register(cors, { origin: true });

  app.get("/health", async () => ({
    ok: true,
    service: "gateway",
    upstream,
  }));

  for (const { prefix, target } of routes) {
    app.all(`${prefix}`, async (req, reply) => {
      try {
        const result = await proxy(
          upstream[target],
          req.url.replace(prefix, "") || "/",
          req.method,
          req.headers as Record<string, string | string[] | undefined>,
          typeof req.body === "string" ? req.body : JSON.stringify(req.body ?? {}),
        );
        reply
          .code(result.statusCode)
          .header("content-type", result.contentType)
          .send(result.body);
      } catch (err) {
        log("error", "proxy failure", { prefix, err: String(err) });
        reply.code(502).send({
          code: "UPSTREAM_UNAVAILABLE",
          message: `${target} unavailable`,
        });
      }
    });
    app.all(`${prefix}/*`, async (req, reply) => {
      try {
        const stripped = req.url.replace(prefix, "") || "/";
        const result = await proxy(
          upstream[target],
          stripped,
          req.method,
          req.headers as Record<string, string | string[] | undefined>,
          typeof req.body === "string" ? req.body : JSON.stringify(req.body ?? {}),
        );
        reply
          .code(result.statusCode)
          .header("content-type", result.contentType)
          .send(result.body);
      } catch (err) {
        log("error", "proxy failure", { prefix, err: String(err) });
        reply.code(502).send({
          code: "UPSTREAM_UNAVAILABLE",
          message: `${target} unavailable`,
        });
      }
    });
  }

  await app.listen({ port: PORT, host: "0.0.0.0" });
  log("info", "gateway listening", { port: PORT });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
