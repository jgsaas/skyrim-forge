import { randomUUID } from "node:crypto";
import { BILLING } from "@skyrim-forge/protocol";
import type { AccountId, CharacterId } from "@skyrim-forge/protocol";
import { ForgeError, nowIso } from "@skyrim-forge/shared";

export interface AccountRecord {
  id: AccountId;
  email: string;
  passwordHash: string;
  creditCents: number;
  characterId: CharacterId | null;
  characterName: string | null;
  createdAt: string;
}

export type LedgerKind = "topup" | "tick";

export interface LedgerEntry {
  id: string;
  accountId: AccountId;
  kind: LedgerKind;
  /** Positive for topup, negative for tick charge */
  deltaCents: number;
  balanceAfterCents: number;
  createdAt: string;
  meta?: Record<string, unknown>;
}

export function remainingTicks(creditCents: number): number {
  return Math.floor(creditCents / BILLING.centsPerTick);
}

export class MemoryStore {
  private accountsById = new Map<AccountId, AccountRecord>();
  private accountsByEmail = new Map<string, AccountRecord>();
  private ledgerByAccount = new Map<AccountId, LedgerEntry[]>();

  createAccount(email: string, passwordHash: string): AccountRecord {
    const normalized = email.toLowerCase();
    if (this.accountsByEmail.has(normalized)) {
      throw new ForgeError("EMAIL_TAKEN", "Email already registered", 409);
    }
    const account: AccountRecord = {
      id: randomUUID(),
      email: normalized,
      passwordHash,
      creditCents: 0,
      characterId: null,
      characterName: null,
      createdAt: nowIso(),
    };
    this.accountsById.set(account.id, account);
    this.accountsByEmail.set(normalized, account);
    this.ledgerByAccount.set(account.id, []);
    return account;
  }

  findByEmail(email: string): AccountRecord | undefined {
    return this.accountsByEmail.get(email.toLowerCase());
  }

  findById(id: AccountId): AccountRecord | undefined {
    return this.accountsById.get(id);
  }

  requireById(id: AccountId): AccountRecord {
    const account = this.findById(id);
    if (!account) {
      throw new ForgeError("ACCOUNT_NOT_FOUND", "Account not found", 404);
    }
    return account;
  }

  createCharacter(accountId: AccountId, name: string): AccountRecord {
    const account = this.requireById(accountId);
    if (account.characterId !== null) {
      throw new ForgeError(
        "CHARACTER_EXISTS",
        "Account already has a character",
        409,
      );
    }
    const trimmed = name.trim();
    if (trimmed.length < 1 || trimmed.length > 32) {
      throw new ForgeError(
        "INVALID_CHARACTER_NAME",
        "Character name must be 1–32 characters",
        400,
      );
    }
    account.characterId = randomUUID();
    account.characterName = trimmed;
    return account;
  }

  credit(accountId: AccountId, amountCents: number, meta?: Record<string, unknown>): LedgerEntry {
    if (amountCents <= 0) {
      throw new ForgeError("INVALID_AMOUNT", "Top-up amount must be positive", 400);
    }
    const account = this.requireById(accountId);
    account.creditCents += amountCents;
    return this.appendLedger(account, "topup", amountCents, meta);
  }

  consumeTick(accountId: AccountId): { account: AccountRecord; entry: LedgerEntry } {
    const account = this.requireById(accountId);
    if (account.creditCents < BILLING.centsPerTick) {
      throw new ForgeError(
        "INSUFFICIENT_CREDITS",
        "Not enough credit for one billing tick",
        402,
        {
          creditCents: account.creditCents,
          requiredCents: BILLING.centsPerTick,
          remainingTicks: remainingTicks(account.creditCents),
        },
      );
    }
    account.creditCents -= BILLING.centsPerTick;
    const entry = this.appendLedger(account, "tick", -BILLING.centsPerTick, {
      tickSeconds: BILLING.tickSeconds,
      chargedCents: BILLING.centsPerTick,
    });
    return { account, entry };
  }

  recentLedger(accountId: AccountId, limit = 50): LedgerEntry[] {
    this.requireById(accountId);
    const entries = this.ledgerByAccount.get(accountId) ?? [];
    return entries.slice(-limit).reverse();
  }

  private appendLedger(
    account: AccountRecord,
    kind: LedgerKind,
    deltaCents: number,
    meta?: Record<string, unknown>,
  ): LedgerEntry {
    const entry: LedgerEntry = {
      id: randomUUID(),
      accountId: account.id,
      kind,
      deltaCents,
      balanceAfterCents: account.creditCents,
      createdAt: nowIso(),
      meta,
    };
    const list = this.ledgerByAccount.get(account.id) ?? [];
    list.push(entry);
    this.ledgerByAccount.set(account.id, list);
    return entry;
  }

  /** Test helper: wipe all state. */
  clear(): void {
    this.accountsById.clear();
    this.accountsByEmail.clear();
    this.ledgerByAccount.clear();
  }
}
