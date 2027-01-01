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
4. Check that you can start the `overnight-coder` and `overnight-security` subagents. If you can't, stop and
   say so. Never do their work yourself.
5. If `node -v` doesn't match `.nvmrc`, continue, but say so in each pull request and in the final report.

Run one plain command at a time, written exactly as shown here. The guard refuses chained commands such as `cd x && git push`. Read and
search files with the Read and Grep tools. `git ls-remote --get-url origin` shows the `<owner>/<repo>`.

## For each task

Take backlog items marked ``Overnight: ready as `<task>` `` on `origin/main`, top to bottom, until 3
branches are waiting. Never invent a task or mark one ready. Skip a task, and say so in the report, if:

- its branch already exists, here or on GitHub
- a pull request was ever opened from its branch, even one that was closed. Check with
  `gh api "repos/<owner>/<repo>/pulls?state=all&head=<owner>:overnight/<task>"`
- it changes the same files as another waiting branch. Check with `git fetch origin overnight/<other>`, then
  `git diff --name-only origin/main...FETCH_HEAD`

You are the **lead**. You reason and judge. The `overnight-coder` subagent writes all the code, and the
`overnight-security` subagent decides whether it is safe. The guard keeps the three roles apart.

### Goal: say what "done" means

Run `git status`. If an earlier task left changes, have a coder put them away with `git stash -u`. Then run
`git switch -c overnight/<task> origin/main`. Read the task and the code it touches, then write the
checklist in `.overnight/<task>.md` before any code exists. If the task won't fit the limits, cover only the
first slice that is useful by itself.

- Each item can be proved true or false, and says how. "Works well" is not an item. "A flower with 0 on
  hand is not in the list, proved by a test" is.
- Cover edge cases, what must not change, and the tests to write. Aim for 5 to 10 items.
- Always include removing this task's item from `docs/backlog.md`. For a slice, keep the item with only the
  remaining work, remove its ready line and don't rename it. No other item may change: put new ideas in the pull request.
- If behaviour changes, include updating the spec or doc that describes it.
- You may correct it until the first check. Then it locks.

Then repeat this loop.

### 1. Reason: what is the next step?

Look at the goal and what was last observed. Write one line in `.overnight/<task>.log.md`: what is still
missing, the likely cause, and the next step. If the last step didn't help, change the approach instead of
repeating it.

### 2. Done?

Done means all three are true **for the same commit**: `check.mjs` passed, you approved every checklist
item, and security approved.

- **Yes:** run `git push -u origin overnight/<task>` by itself. Write the pull request in
  `.overnight/<task>.pr.md` using the format below, then open it into `main`. Never merge. The title can't
  contain quotes, backticks or `$`.
  - On a computer: `gh pr create --base main --head overnight/<task> --title "<title>" --body-file .overnight/<task>.pr.md`
  - In a cloud session, where that fails: `gh api repos/<owner>/<repo>/pulls -f title="<title>" -f
    head=overnight/<task> -f base=main -F body=@.overnight/<task>.pr.md`, on one line
- **Stop:** if 4 attempts are used, security answered `Needs owner`, or a locked checklist is wrong, leave the
  branch unpushed and report why.
- **No:** continue.

### 3. Act: one step, by the coder

Start `overnight-coder` in the foreground with the task, the checklist path and the limits. After that,
continue the same coder with SendMessage (if you can't, start a new one). Give it what failed, the evidence
and what was expected, not the fix.

### 4. Observe: read what really happened

Don't rely on anyone's summary. If a step fails, finish that step, then go back to Reason.

1. Run `node .claude/overnight/check.mjs`. Once it starts checking the code, it uses one of 4
   attempts.
2. Read `.overnight/<task>.diff` and judge every checklist item, including ones that passed before. Would
   each test fail if the feature were broken? Find out for the main ones: write a broken copy of the code and a
   copy of its test in `.overnight/`, run that with `npx jest`, then delete both before the next check. Never
   change the real code, and never let a test write files or run commands.
   Write `.overnight/<task>.review.md` from scratch each round, one line per item: `PASS` or `FAIL`, then the
   evidence. No evidence means `FAIL`. If all pass, add `Approved: <commit>` with the full hash from
   `git rev-parse HEAD`. The word `FAIL` anywhere in the file blocks the push.
3. Only if every item passed, start a new `overnight-security` in the foreground. Give it the task name and nothing else, so
   it judges the code and not your opinion.

If a task is ambiguous, needs a protected file, or could change saved data, skip it and report why.

## Pull request format

Keep everything above the fold under 250 words, in plain language.

- **What changed:** two sentences, from the florist's point of view.
- **Read in this order:** each file, with one line on why it changed.
- **The key decision:** what was chosen, what else was considered, and why.
- **Try it:** steps to check it by hand in the preview.
- **Risks:** what could go wrong, and anything not tested.
- **Left out:** remaining slices, if the task was split.
- **Result:** one line, such as "10 of 10 items passed on attempt 2 of 4, security approved".

Below that, fold the evidence into `<details><summary>Evidence</summary>`: each checklist item with its proof,
what earlier attempts got wrong, and the security result for each area.

## Finish

End with a short report: each task as opened, skipped or failed, with its reason. For a failed task, tell the
owner to remove its ready line or change the item, because the next run will otherwise try it again. Put the pull request to
review first at the top.
