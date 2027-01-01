// Backlog rules for an overnight task. Approved tasks carry a line that only a person adds:
//   Overnight: ready as `task-name`
const READY = /^Overnight: ready as `([a-z0-9-]+)`/m;

/** Split into the intro and one entry per "## " heading. */
const split = (text) =>
  text
    .replaceAll('\r\n', '\n')
    .split(/^(?=## )/m)
    .map((part) => part.trim());
const heading = (entry) => entry.split('\n')[0];
const isTask = (task) => (entry) => entry.match(READY)?.[1] === task;

export const isReady = (backlog, task) => split(backlog).slice(1).some(isTask(task));

/** Problems with how a task changed the backlog, comparing main with the branch. */
export function backlogProblems(before, after, task) {
  const old = split(before);
  const now = split(after);
  const own = heading(old.slice(1).find(isTask(task)));
  const problems = [];

  const remaining = now.find((entry) => heading(entry) === own);
  if (remaining && READY.test(remaining)) {
    problems.push(
      `remove "${own}" from docs/backlog.md, or for a split task leave only what remains, without its ready line`,
    );
  }
  const others = (entries) => entries.filter((entry) => heading(entry) !== own).join('\n\n');
  if (others(old) !== others(now))
    problems.push('docs/backlog.md: only the entry for this task may change');
  return problems;
}
