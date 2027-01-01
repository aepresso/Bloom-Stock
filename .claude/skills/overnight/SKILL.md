---
name: overnight
description: Work through the approved overnight queue, one small reviewable pull request per task. Only for the scheduled overnight run.
disable-model-invocation: true
---

# Overnight run

Nobody is awake to answer questions. The goal is work that can be understood in one morning, not the
most work. The queue and limits are in [docs/overnight.md](../../../docs/overnight.md).

## Before starting

1. Run `node -p process.env.OVERNIGHT_LOOP`. If it doesn't print `1`, the guard is off: stop and say so.
2. Run `git fetch origin main`, then `npm ci`.
3. Run `git ls-remote --heads origin 'overnight/*'`. Each branch listed is waiting for review. If there
   are 3 or more, stop: the reviewer needs to catch up first.

## For each task

Take tasks from the **Ready** list, top to bottom, until 3 branches are waiting. Skip a task whose branch
already exists, or one that changes the same files as another waiting branch. Never invent a task.

1. Run `git switch -c overnight/<task> origin/main`. Always start from `main`, never from another task.
2. Plan before editing. If the task won't fit the limits, pick the first slice that is useful by itself,
   build only that, and list the remaining slices in the pull request.
3. Make the change with tests. Leave unrelated code alone, even if it could be better. Never weaken or
   delete an existing test to make it pass.
4. Commit, then run `node .claude/overnight/check.mjs`. If it fails, fix the cause and run it again. It
   allows 4 attempts. If it says they are used up, leave the branch unpushed and go to the next task.
5. Run `git push -u origin overnight/<task>` by itself, then open a pull request into `main` using the
   format below. Never merge.

If a task is ambiguous, needs a protected file, or could change saved data, skip it and report why.

## Pull request format

Keep it under one page, in plain language.

- **What changed:** two sentences, from the florist's point of view.
- **Read in this order:** each file, with one line on why it changed.
- **The key decision:** what was chosen, what else was considered, and why.
- **Try it:** steps to check it by hand in the preview.
- **Risks:** what could go wrong, and anything not tested.
- **Left out:** remaining slices, if the task was split.

## Finish

End with a short report: each task as opened, skipped or failed, with its reason. Put the pull request to
review first at the top.
