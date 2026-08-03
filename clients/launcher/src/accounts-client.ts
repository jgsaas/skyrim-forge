import {
  AccountSummarySchema,
  AuthTokensSchema,
  BILLING,
  DEFAULT_PORTS,
  type AccountSummary,
  type AuthTokens,
  type LoginRequest,
} from "@skyrim-forge/protocol";

export interface AccountsClientOptions {
  gatewayBaseUrl?: string;
  fetchImpl?: typeof fetch;
}

export interface LoginResult {
  tokens: AuthTokens;
  account: AccountSummary;
}

export interface PlaytimeDisplay {
  creditCents: number;
  remainingTicks: number;
  remainingMinutes: number;
  estimatedHours: number;
  usdPerHour: number;
  centsPerTick: number;
  label: string;
}

export function defaultGatewayUrl(): string {
  return (
    process.env.GATEWAY_URL ?? `http://127.0.0.1:${DEFAULT_PORTS.gateway}`
  );
}

/**
 * Gateway `/accounts` client. Stub-friendly: any fetchImpl can return fixtures
 * when the accounts service is not running.
 */
export class AccountsClient {
  private readonly base: string;
  private readonly fetchImpl: typeof fetch;

  constructor(options: AccountsClientOptions = {}) {
    this.base = (options.gatewayBaseUrl ?? defaultGatewayUrl()).replace(
      /\/$/,
      "",
    );
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  async login(body: LoginRequest): Promise<LoginResult> {
    const res = await this.fetchImpl(`${this.base}/accounts/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const json = (await res.json()) as unknown;
    if (!res.ok) {
      const err = json as { message?: string; code?: string };
      throw new Error(
        err.message ?? `Login failed (${res.status})`,
      );
    }
    const parsed = json as { tokens: unknown; account: unknown };
    return {
      tokens: AuthTokensSchema.parse(parsed.tokens),
      account: AccountSummarySchema.parse(parsed.account),
    };
  }

  async getAccount(accessToken: string): Promise<AccountSummary> {
    const res = await this.fetchImpl(`${this.base}/accounts/me`, {
      headers: { authorization: `Bearer ${accessToken}` },
    });
    const json = (await res.json()) as unknown;
    if (!res.ok) {
      const err = json as { message?: string };
      throw new Error(err.message ?? `Account fetch failed (${res.status})`);
    }
    return AccountSummarySchema.parse(json);
  }
}

/** Format prepaid playtime / credits for the launcher UI. */
export function formatPlaytimeDisplay(account: {
  creditCents: number;
  remainingTicks: number;
}): PlaytimeDisplay {
  const remainingMinutes =
    account.remainingTicks * (BILLING.tickSeconds / 60);
  const estimatedHours = remainingMinutes / 60;
  return {
    creditCents: account.creditCents,
    remainingTicks: account.remainingTicks,
    remainingMinutes,
    estimatedHours,
    usdPerHour: BILLING.usdPerHour,
    centsPerTick: BILLING.centsPerTick,
    label: `${remainingMinutes} min (~${estimatedHours.toFixed(2)} h) · $${(account.creditCents / 100).toFixed(2)} credit`,
  };
}

/**
 * Offline stub account used when gateway is unreachable (dev UX only).
 * Not a real auth session.
 */
export function stubOfflineAccount(email: string): LoginResult {
  const now = new Date().toISOString();
  return {
    tokens: {
      accessToken: "stub-access-token",
      refreshToken: "stub-refresh-token",
      expiresInSec: 3600,
    },
    account: {
      id: "00000000-0000-4000-8000-000000000001",
      email,
      creditCents: 100,
      remainingTicks: 100,
      characterId: null,
      createdAt: now,
    },
  };
}
