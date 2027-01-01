# Overnight loop

An unattended Claude Code run that turns approved tasks into small pull requests. Nothing it makes
reaches `main` until a person reviews and merges it, because merging deploys the live app
([CI/CD](ci.md)).

## Choosing tasks

The [backlog](backlog.md) is the only list. The loop works on items marked `Overnight: ready`, top to
bottom. Only a person adds that mark, once the item says what "done" means.

Each pull request removes its own item from the backlog, so the two land together when you merge. If you
close the pull request instead, the item stays. The loop can't change any other item.

Each short name is used once. After you close a pull request, the loop won't build that item again until you
mark it with a new name. A task that failed without a pull request is tried again on the next run from a
fresh clone, unless you remove its mark.

## Limits

| Limit | Value | Why |
|---|---|---|
| Tasks waiting for review | 3 | Also the most per night. With 3 unreviewed branches, the next run does nothing |
| App code per pull request | 300 changed lines | Small enough to read closely in one sitting |
| All changes per pull request | 600 lines, 10 files | Includes tests and docs |
| Attempts per task | 4 | Stops it going in circles |

A large task is split into slices that each fit. Its backlog item then keeps only the remaining work,
without the mark, until you mark it ready again with a new name.

**Delete the branch after you merge or close its pull request.** That is what frees its place.

It can't change saved data or photo code, types, dependencies, deployment settings, the settings of the
checks, or these limits. The full list
is in [limits.mjs](../.claude/overnight/limits.mjs).

## How it works

Each task repeats one loop until it is done:

| Step | What happens | Who |
|---|---|---|
| Goal | Write a checklist of what "done" means, before any code exists | Lead |
| Reason | Decide the next step from what was last observed | Lead |
| Done? | Checks, lead and security must all approve the same commit | Lead |
| Act | Write the code and tests, or fix what failed | Coder |
| Observe | Run the checks, judge every item, then review security | Lead, then security |

If it is done, the lead opens a pull request. After 4 attempts, or if security says a person should decide,
it stops and reports instead. A new commit cancels earlier approvals. No agent can approve its own work: the
lead can't edit code, the coder can't edit the checklist, and only security can write its result.

| File | Job |
|---|---|
| [limits.mjs](../.claude/overnight/limits.mjs) | The numbers and protected files |
| [backlog.mjs](../.claude/overnight/backlog.mjs) | Checks that the finished item, and nothing else, left the backlog |
| [check.mjs](../.claude/overnight/check.mjs) | Counts attempts, locks the checklist, checks size, runs the tests |
| [guard.mjs](../.claude/overnight/guard.mjs) | Blocks risky actions, and any push that hasn't passed the check and both reviews |
| [settings.json](../.claude/settings.json) | Runs the guard before each action |
| [SKILL.md](../.claude/skills/overnight/SKILL.md) | The lead's instructions |
| [overnight-coder.md](../.claude/agents/overnight-coder.md) | The coder's instructions |
| [overnight-security.md](../.claude/agents/overnight-security.md) | The security reviewer's instructions |

The guard needs Claude Code 2.1.314 or later, and only acts when the environment variable `OVERNIGHT_LOOP` is
`1`. The lead can only run a
short list of commands, but its throwaway tests are code, so the guard can't limit what they do. The coder's commands are matched as text, which catches mistakes rather than every
possible bypass, so `check.mjs` also rejects any commit that changes a protected file. The real boundary is that the run has no production
credentials, and that `main` is protected on GitHub.
