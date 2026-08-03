# @skyrim-forge/protocol

Shared Zod schemas and constants for Skyrim Forge wire contracts.

## Contents

- Envelope + error shapes
- Accounts / billing
- Worlds / presence
- Authority (inventory, position, drops)
- Social (chat, guild, trade, voice stub)
- Economy (NPC shops, Grand Exchange)
- Skills / XP / spells / enchant

## Usage

```ts
import { RegisterRequestSchema, WORLDS, BILLING } from "@skyrim-forge/protocol";
```

## Test

```bash
pnpm --filter @skyrim-forge/protocol test
```
