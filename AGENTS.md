# Skyrim Forge — Agent Authority

## Permissions (user-granted)

Cursor and **Agent 1** have **full** command, shell, and run permissions for this project, including:

- Unrestricted CLI approval mode (`approvalMode: unrestricted`)
- Full shell / PowerShell / command-prompt execution (prefer `required_permissions: ["all"]` on this pCloud workspace)
- Network, package installs, docker, git, and GitHub (`jgsaas/skyrim-forge`)
- MCP tools needed for coordination

## Agent 1 — Lead

Agent 1 has **full authority** to:

- Plan architecture and change task scope
- **Spawn, resume, reassign, and stop** Task subagents (Agents 2–8) freely
- Coordinate parallel workstreams and resolve ownership conflicts
- Commit and push cohesive milestones to the GitHub repo

Subagents inherit the same run permissions and should not wait for the user to approve routine shell/MCP/fetch calls.

## Roster

| Agent | Domain |
|-------|--------|
| 1 | Lead / coordination |
| 2 | Server & worlds |
| 3 | Mod, launcher, Steam, input |
| 4 | Trading, chat, Grand Exchange, NPC economy |
| 5 | Skilling |
| 6 | Git, READMEs, docs, theme consistency |
| 7 | Server authority & anti-cheat |
| 8 | Accounts, payment, usage tracking |

## IDE Run Mode

For zero approval prompts in the desktop agent, set **Cursor Settings → Agents → Approvals & Execution → Run Everything**.
