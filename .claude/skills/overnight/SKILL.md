---
name: overnight
description: Work through the approved overnight queue, one small reviewable pull request per task. Only for the scheduled overnight run.
disable-model-invocation: true
---

# Overnight run

Nobody is awake to answer questions. The goal is work that can be understood in one morning, not the
most work. Tasks are in the [backlog](../../../docs/backlog.md), and the limits are in
[docs/overnight.md](../../../docs/overnight.md).

## Before starting

1. Run `node -p process.env.OVERNIGHT_LOOP`. If it doesn't print `1`, the guard is off: stop and say so.
2. Run `git fetch origin main`, then `npm ci`.
3. Run `git ls-remote --heads origin 'overnight/*'`. Each branch listed is waiting for review. If there
   are 3 or more, stop: the reviewer needs to catch up first.

## For each task

Take backlog items marked ``Overnight: ready as `<task>` `` on `origin/main`, top to bottom, until 3
branches are waiting. Skip a task whose branch already exists, or one that changes the same files as another
waiting branch. Never invent a task or mark one ready.

You are the **lead**. You reason and judge. The `overnight-coder` subagent writes all the code, and the
`overnight-security` subagent decides whether it is safe. The guard keeps the three roles apart.

### Goal: say what "done" means

Run `git switch -c overnight/<task> origin/main`. Read the task and the code it touches, then write the
checklist in `.overnight/<task>.md` before any code exists. If the task won't fit the limits, cover only the
first slice that is useful by itself.

- Each item can be proved true or false, and says how. "Works well" is not an item. "A flower with 0 on
  hand is not in the list, proved by a test" is.
- Cover edge cases, what must not change, and the tests to write. Aim for 5 to 10 items.
- Always include removing this task's item from `docs/backlog.md`. For a slice, keep the item with only the
  remaining work and remove its ready line. No other item may change: put new ideas in the pull request.
- It locks at the first check.

Then repeat this loop.

### 1. Reason: what is the next step?

Look at the goal and what was last observed. Write one line in `.overnight/<task>.log.md`: what is still
missing, the likely cause, and the next step. If the last step didn't help, change the approach instead of
repeating it.

### 2. Done?

Done means all three are true **for the same commit**: `check.mjs` passed, you approved every checklist
item, and security approved.

- **Yes:** run `git push -u origin overnight/<task>` by itself. Write the pull request in
  `.overnight/<task>.pr.md` using the format below, then open it into `main`. Never merge.
  - On a computer: `gh pr create --base main --title "<title>" --body-file .overnight/<task>.pr.md`
  - In a cloud session, where that fails: `gh api repos/<owner>/<repo>/pulls -f title="<title>" -f
    head=overnight/<task> -f base=main -F body=@.overnight/<task>.pr.md`, on one line
- **Stop:** if 4 attempts are used, security answered `Needs owner`, or the checklist is wrong, leave the
  branch unpushed and report why.
- **No:** continue.

### 3. Act: one step, by the coder

Start `overnight-coder` in the foreground with the task, the checklist path and the limits. After that,
continue the same coder with SendMessage (if you can't, start a new one). Give it what failed, the evidence
and what was expected, not the fix.

### 4. Observe: read what really happened

Don't rely on anyone's summary. Stop observing at the first failure and go back to Reason.

1. Run `node .claude/overnight/check.mjs`. Each run uses one of 4 attempts.
2. Read `.overnight/<task>.diff` and judge every checklist item, including ones that passed before. Would
   each test fail if the feature were broken? Write `.overnight/<task>.review.md`, one line per item: `PASS`
   or `FAIL`, then the evidence. No evidence means `FAIL`. If all pass, add `Approved: <commit>`.
3. Only then start a new `overnight-security` in the foreground. Give it the task name and nothing else, so
   it judges the code and not your opinion.

If a task is ambiguous, needs a protected file, or could change saved data, skip it and report why.

## Pull request format

Keep it under one page, in plain language.

- **What changed:** two sentences, from the florist's point of view.
- **Read in this order:** each file, with one line on why it changed.
- **The key decision:** what was chosen, what else was considered, and why.
- **Try it:** steps to check it by hand in the preview.
- **Risks:** what could go wrong, and anything not tested.
- **Checklist:** every item with its evidence, and how many attempts it took.
- **Security:** the security reviewer's result for each area.
- **Left out:** remaining slices, if the task was split.

## Finish

End with a short report: each task as opened, skipped or failed, with its reason. Put the pull request to
review first at the top.
