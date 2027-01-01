// Run after committing a task: node .claude/overnight/check.mjs
// Counts the attempt, checks the size limits, then runs the project's own checks.
import { execFileSync, execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { backlogProblems, isReady } from './backlog.mjs';
import {
  BRANCH,
  MAX_APP_LINES,
  MAX_ATTEMPTS,
  MAX_FILES,
  MAX_TOTAL_LINES,
  isProtected,
} from './limits.mjs';

// quotePath off, so a protected file with an accented name is still recognised.
const git = (...args) =>
  execFileSync('git', ['-c', 'core.quotePath=false', ...args], { encoding: 'utf8' }).trim();
const stop = (message) => {
  console.error(message);
  process.exit(1);
};

const branch = git('branch', '--show-current');
if (!BRANCH.test(branch)) stop(`"${branch}" is not an overnight/<task> branch.`);
if (git('status', '--porcelain')) stop('Commit everything first. This did not use an attempt.');

const task = branch.replace('overnight/', '');
const backlogOnMain = git('show', 'origin/main:docs/backlog.md');
if (!isReady(backlogOnMain, task))
  stop(`"${task}" is not marked ready in docs/backlog.md on main.`);
const checklist = `.overnight/${task}.md`;
if (!existsSync(checklist)) stop(`Write ${checklist} first. This did not use an attempt.`);
// Jest would run these too, and a test against a broken copy is meant to fail.
const experiments = readdirSync('.overnight').filter((file) => /\.tsx?$/.test(file));
if (experiments.length)
  stop(`Delete ${experiments.join(', ')} from .overnight first. This did not use an attempt.`);

// 1. Count the attempt. Kept inside .git so it never shows up in a commit.
const records = git('rev-parse', '--absolute-git-dir') + '/overnight';
mkdirSync(records, { recursive: true });
const name = branch.replace('/', '-');
const attemptsFile = join(records, `${name}.attempts`);
const attempt = (existsSync(attemptsFile) ? Number(readFileSync(attemptsFile, 'utf8')) : 0) + 1;
if (attempt > MAX_ATTEMPTS)
  stop(`All ${MAX_ATTEMPTS} attempts used. Stop this task and report it.`);
writeFileSync(attemptsFile, String(attempt));
console.log(`Attempt ${attempt} of ${MAX_ATTEMPTS}`);

// The checklist locks at the first attempt, so it can't be loosened to fit the code.
const hash = createHash('sha256').update(readFileSync(checklist)).digest('hex');
const lockFile = join(records, `${name}.checklist`);
if (attempt === 1) writeFileSync(lockFile, hash);
else if (readFileSync(lockFile, 'utf8') !== hash)
  stop('The checklist changed after the first attempt.');

// 2. Is the change small enough to review, away from protected files, and off the backlog?
const rows = git('diff', '--numstat', '--no-renames', 'origin/main...HEAD')
  .split('\n')
  .filter(Boolean);
if (rows.length === 0) stop('Nothing has changed compared with main.');
let app = 0;
let total = 0;
const problems = [];
for (const row of rows) {
  const [added, removed, file] = row.split('\t');
  const lines = (Number(added) || 0) + (Number(removed) || 0);
  total += lines;
  if (!file.startsWith('__tests__/') && !file.endsWith('.md')) app += lines;
  if (isProtected(file)) problems.push(`${file} is protected`);
}
problems.push(...backlogProblems(backlogOnMain, git('show', 'HEAD:docs/backlog.md'), task));
if (app > MAX_APP_LINES) problems.push(`${app} lines of app code, limit ${MAX_APP_LINES}`);
if (total > MAX_TOTAL_LINES) problems.push(`${total} lines in total, limit ${MAX_TOTAL_LINES}`);
if (rows.length > MAX_FILES) problems.push(`${rows.length} files, limit ${MAX_FILES}`);
if (problems.length) stop(`Not ready for review:\n- ${problems.join('\n- ')}`);

// 3. The same checks as CI.
for (const command of [
  'npm run typecheck',
  'npm run lint',
  'npm test -- --ci',
  'npm run check:docs',
]) {
  try {
    execSync(command, { stdio: 'inherit' });
  } catch {
    stop(`Failed: ${command}`);
  }
}

// 4. Remember exactly which commit passed, and save its diff for the two reviews.
const commit = git('rev-parse', 'HEAD');
writeFileSync(join(records, `${name}.passed`), commit);
writeFileSync(
  checklist.replace(/\.md$/, '.diff'),
  `Commit: ${commit}\n\n${git('diff', 'origin/main...HEAD')}\n`,
);
console.log(`Passed: ${app} lines of app code, ${total} in total, ${rows.length} files.`);
