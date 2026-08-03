import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { envInt, envString, log } from "@skyrim-forge/shared";
import {
  AccountsClient,
  formatPlaytimeDisplay,
  stubOfflineAccount,
} from "./accounts-client.js";
import { installModPackage, readPackageManifest } from "./mod-install.js";
import { detectSteamInstall } from "./steam-detect.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const UI_DIR = join(__dirname, "../ui");

export interface LauncherServerOptions {
  port?: number;
  gatewayUrl?: string;
  allowOfflineStub?: boolean;
  installRoot?: string;
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on("data", (c) => chunks.push(Buffer.from(c)));
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

function sendJson(res: ServerResponse, status: number, body: unknown): void {
  res.writeHead(status, {
    "content-type": "application/json",
    "access-control-allow-origin": "*",
  });
  res.end(JSON.stringify(body));
}

function contentType(filePath: string): string {
  switch (extname(filePath)) {
    case ".html":
      return "text/html; charset=utf-8";
    case ".css":
      return "text/css; charset=utf-8";
    case ".js":
      return "text/javascript; charset=utf-8";
    case ".json":
      return "application/json";
    default:
      return "application/octet-stream";
  }
}

function serveStatic(res: ServerResponse, rel: string): void {
  const safe = rel === "/" || rel === "" ? "/index.html" : rel;
  const filePath = join(UI_DIR, safe.replace(/^\//, ""));
  if (!filePath.startsWith(UI_DIR) || !existsSync(filePath)) {
    res.writeHead(404).end("Not found");
    return;
  }
  res.writeHead(200, { "content-type": contentType(filePath) });
  res.end(readFileSync(filePath));
}

export function createLauncherServer(options: LauncherServerOptions = {}) {
  const port = options.port ?? envInt("LAUNCHER_PORT", 5173);
  const gatewayUrl =
    options.gatewayUrl ??
    envString("GATEWAY_URL", "http://127.0.0.1:8080");
  const allowOfflineStub =
    options.allowOfflineStub ??
    process.env.LAUNCHER_OFFLINE_STUB !== "0";
  const defaultInstallRoot =
    options.installRoot ??
    process.env.LAUNCHER_INSTALL_DIR ??
    join(process.cwd(), ".forge-install");

  const accounts = new AccountsClient({ gatewayBaseUrl: gatewayUrl });

  const server = createServer(async (req, res) => {
    const method = req.method ?? "GET";
    const url = new URL(req.url ?? "/", `http://127.0.0.1:${port}`);

    if (method === "OPTIONS") {
      res.writeHead(204, {
        "access-control-allow-origin": "*",
        "access-control-allow-methods": "GET,POST,OPTIONS",
        "access-control-allow-headers": "content-type,authorization",
      });
      res.end();
      return;
    }

    try {
      if (method === "GET" && url.pathname === "/health") {
        sendJson(res, 200, {
          ok: true,
          service: "launcher",
          gatewayUrl,
          stubHonesty: {
            electron: "Lightweight Node+HTML UI; Electron not bundled in v0",
            skseInjection: false,
            steamRegistry: "mockable stub",
          },
        });
        return;
      }

      if (method === "GET" && url.pathname === "/api/steam") {
        const override = process.env.LAUNCHER_STEAM_ROOT;
        sendJson(
          res,
          200,
          detectSteamInstall({
            overrideRoot: override,
          }),
        );
        return;
      }

      if (method === "GET" && url.pathname === "/api/mod/manifest") {
        sendJson(res, 200, {
          manifest: readPackageManifest(),
          defaultInstallRoot,
        });
        return;
      }

      if (method === "POST" && url.pathname === "/api/login") {
        const raw = await readBody(req);
        const body = JSON.parse(raw || "{}") as {
          email?: string;
          password?: string;
        };
        if (!body.email || !body.password) {
          sendJson(res, 400, {
            code: "INVALID_BODY",
            message: "email and password required",
          });
          return;
        }
        try {
          const result = await accounts.login({
            email: body.email,
            password: body.password,
          });
          sendJson(res, 200, {
            ...result,
            playtime: formatPlaytimeDisplay(result.account),
            offlineStub: false,
          });
        } catch (err) {
          if (allowOfflineStub) {
            const stub = stubOfflineAccount(body.email);
            sendJson(res, 200, {
              ...stub,
              playtime: formatPlaytimeDisplay(stub.account),
              offlineStub: true,
              warning: String(err),
            });
            return;
          }
          sendJson(res, 502, {
            code: "GATEWAY_UNAVAILABLE",
            message: String(err),
          });
        }
        return;
      }

      if (method === "POST" && url.pathname === "/api/install") {
        const raw = await readBody(req);
        const body = JSON.parse(raw || "{}") as { destinationDir?: string };
        const destinationDir = body.destinationDir || defaultInstallRoot;
        const result = installModPackage({ destinationDir });
        sendJson(res, result.ok ? 200 : 400, result);
        return;
      }

      if (method === "GET" || method === "HEAD") {
        serveStatic(res, url.pathname);
        return;
      }

      sendJson(res, 404, { code: "NOT_FOUND", message: "Unknown route" });
    } catch (err) {
      log("error", "launcher request failed", { err: String(err) });
      sendJson(res, 500, {
        code: "INTERNAL",
        message: String(err),
      });
    }
  });

  return {
    port,
    gatewayUrl,
    listen: () =>
      new Promise<void>((resolve) => {
        server.listen(port, "127.0.0.1", () => {
          log("info", "launcher UI listening", {
            port,
            url: `http://127.0.0.1:${port}`,
            gatewayUrl,
          });
          resolve();
        });
      }),
    close: () =>
      new Promise<void>((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      }),
  };
}
