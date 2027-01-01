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

You are the **lead**: you write the checklist and review the result. The `overnight-coder` subagent writes
all the code. The guard stops you from editing code, and stops the coder from editing the checklist.

1. **Branch.** Run `git switch -c overnight/<task> origin/main`. Always start from `main`.
2. **Write the checklist** in `.overnight/<task>.md`, before any code exists. Read the task and the code it
   touches first. If it won't fit the limits, cover only the first slice that is useful by itself.
   - Each item is one thing that can be proved true or false, with how to prove it. "Works well" is not
     an item. "A flower with 0 on hand is not in the list, proved by a test" is.
   - Cover what "done" means, edge cases, what must not change, and the tests to write.
   - Aim for 5 to 10 items. It is locked at the first check.
3. **Hand over.** Start `overnight-coder` in the foreground with the task, the checklist path and the
   limits. Don't tell it how to write the code.
4. **Check.** Run `node .claude/overnight/check.mjs`. Each run is one of 4 attempts.
5. **Review.** If the check passes, read the full diff (`git diff origin/main...HEAD`) and judge every item
   yourself. Don't rely on the coder's summary. Read the tests too: would each one fail if the feature
   were broken? Write `.overnight/<task>.review.md`, one line per item: `PASS` or `FAIL`, then the
   evidence (`file:line` or command output). No evidence means `FAIL`.
6. **Send it back** if the check or any item failed. Continue the same coder with SendMessage (if you
   can't, start a new one). Give it the failed items, the evidence and what was expected, not the fix.
   Then go back to step 4 and review every item again, because a fix can break another item.
7. **Approve** when every item passes. Get the commit with `git rev-parse HEAD` and add the line
   `Approved: <commit>` to the review file. Never approve to save time.
8. **Publish.** Run `git push -u origin overnight/<task>` by itself, then open a pull request into `main`
   using the format below. Never merge.

After 4 attempts, leave the branch unpushed, report which items still fail, and go to the next task. Do the
same if the checklist turns out to be wrong.

If a task is ambiguous, needs a protected file, or could change saved data, skip it and report why.

## Pull request format

Keep it under one page, in plain language.

- **What changed:** two sentences, from the florist's point of view.
- **Read in this order:** each file, with one line on why it changed.
- **The key decision:** what was chosen, what else was considered, and why.
- **Try it:** steps to check it by hand in the preview.
- **Risks:** what could go wrong, and anything not tested.
- **Checklist:** every item with its evidence, and how many attempts it took.
- **Left out:** remaining slices, if the task was split.

## Finish

End with a short report: each task as opened, skipped or failed, with its reason. Put the pull request to
review first at the top.
