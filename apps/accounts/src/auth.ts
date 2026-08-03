import jwt from "jsonwebtoken";
import type { AccountId } from "@skyrim-forge/protocol";
import { envInt, envString, ForgeError } from "@skyrim-forge/shared";

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  expiresInSec: number;
}

export interface AccessClaims {
  sub: AccountId;
  typ: "access";
}

export interface RefreshClaims {
  sub: AccountId;
  typ: "refresh";
}

export function loadJwtConfig(): {
  accessSecret: string;
  refreshSecret: string;
  accessExpiresSec: number;
  refreshExpiresSec: number;
} {
  return {
    accessSecret: envString(
      "JWT_ACCESS_SECRET",
      "dev-access-secret-change-me",
    ),
    refreshSecret: envString(
      "JWT_REFRESH_SECRET",
      "dev-refresh-secret-change-me",
    ),
    accessExpiresSec: envInt("JWT_ACCESS_EXPIRES_SEC", 900),
    refreshExpiresSec: envInt("JWT_REFRESH_EXPIRES_SEC", 60 * 60 * 24 * 7),
  };
}

export function issueTokens(accountId: AccountId): TokenPair {
  const cfg = loadJwtConfig();
  const accessToken = jwt.sign(
    { sub: accountId, typ: "access" } satisfies AccessClaims,
    cfg.accessSecret,
    { expiresIn: cfg.accessExpiresSec },
  );
  const refreshToken = jwt.sign(
    { sub: accountId, typ: "refresh" } satisfies RefreshClaims,
    cfg.refreshSecret,
    { expiresIn: cfg.refreshExpiresSec },
  );
  return {
    accessToken,
    refreshToken,
    expiresInSec: cfg.accessExpiresSec,
  };
}

export function verifyAccessToken(token: string): AccessClaims {
  const cfg = loadJwtConfig();
  try {
    const payload = jwt.verify(token, cfg.accessSecret) as jwt.JwtPayload;
    if (payload.typ !== "access" || typeof payload.sub !== "string") {
      throw new ForgeError("INVALID_TOKEN", "Invalid access token", 401);
    }
    return { sub: payload.sub, typ: "access" };
  } catch (err) {
    if (err instanceof ForgeError) throw err;
    throw new ForgeError("INVALID_TOKEN", "Invalid or expired access token", 401);
  }
}

export function bearerFromHeader(
  authorization: string | undefined,
): string {
  if (!authorization?.startsWith("Bearer ")) {
    throw new ForgeError("UNAUTHORIZED", "Bearer token required", 401);
  }
  return authorization.slice("Bearer ".length).trim();
}
