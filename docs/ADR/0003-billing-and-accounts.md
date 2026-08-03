# ADR 0003: Accounts and prepaid playtime billing

## Status

Accepted

## Context

Playtime funds servers/dev at $0.10/hour in 6-minute increments. One character per account. Email/password registration required.

## Decision

- `apps/accounts` owns auth (bcrypt password hashes, JWT access + refresh) and prepaid credit ledger.
- Billing unit: **tick** = 6 minutes = **$0.01** at $0.10/hour.
- Credits stored as integer **mils** (1/1000 USD) or cents; v0 uses integer **cents**.
- Mock payment provider for local/dev top-ups only — no live card processing.
- Gateway rejects gameplay connections when remaining ticks < 1 (grace disconnect after current tick).

## Consequences

- Simple prepaid model without subscriptions
- Production payment processor is a future swap behind `PaymentProvider` interface
