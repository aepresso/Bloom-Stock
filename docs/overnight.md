# Overnight loop

An unattended Claude Code run that turns approved tasks into small pull requests. Nothing it makes
reaches `main` until a person reviews and merges it, because merging deploys the live app
([CI/CD](ci.md)).

## Ready

Only tasks listed here are worked on, top to bottom. The name in code is the branch name.

1. `hide-empty-flowers`: [Hide flowers with no stock from the Stock tab](backlog.md#hide-flowers-with-no-stock-from-the-stock-tab)

Add a task only when its backlog entry or spec says what "done" means.

## Limits

| Limit | Value | Why |
|---|---|---|
| Tasks waiting for review | 3 | Also the most per night. With 3 unreviewed branches, the next run does nothing |
| App code per pull request | 300 changed lines | Small enough to read closely in one sitting |
| All changes per pull request | 600 lines, 10 files | Includes tests and docs |
| Attempts per task | 4 | Stops it going in circles |

A large task is split into slices that each fit. The next slice waits until the first is merged and you
add it to the list above.

**Delete the branch after you merge or close its pull request.** That is what frees its place.

It can't change saved data code, types, dependencies, deployment settings or these limits. The full list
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
| [check.mjs](../.claude/overnight/check.mjs) | Counts attempts, locks the checklist, checks size, runs the tests |
| [guard.mjs](../.claude/overnight/guard.mjs) | Blocks risky actions, and any push that hasn't passed the check and both reviews |
| [settings.json](../.claude/settings.json) | Runs the guard before each action |
| [SKILL.md](../.claude/skills/overnight/SKILL.md) | The lead's instructions |
| [overnight-coder.md](../.claude/agents/overnight-coder.md) | The coder's instructions |
| [overnight-security.md](../.claude/agents/overnight-security.md) | The security reviewer's instructions |

The guard only acts when the environment variable `OVERNIGHT_LOOP` is `1`. It matches text, so it catches
mistakes rather than every possible bypass. The real boundary is that the run has no production
credentials, and that `main` is protected on GitHub.
