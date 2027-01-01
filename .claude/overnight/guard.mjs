// Runs before every tool call (see .claude/settings.json). Exit code 2 blocks the call.
// It only acts when OVERNIGHT_LOOP=1, so normal sessions are unaffected.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

import { BRANCH, MAX_WAITING, isProtected } from './limits.mjs';

if (process.env.OVERNIGHT_LOOP !== '1') process.exit(0);

const block = (reason) => {
  console.error(
    `Blocked by the overnight guard: ${reason} Do not work around it. Use an allowed command, or report it and move on.`,
  );
  process.exit(2);
};

const root = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();

// The lead judges code but never writes it, so it gets a short list instead of a block list.
const TASK = '[a-z0-9-]+';
const REPO = String.raw`repos\/[\w.-]+\/[\w.-]+\/pulls`;
const LEAD = [
  /^(ls|pwd)$/,
  /^git (status|log|diff|show|rev-parse|branch --(show-current|list))\b(?!.*--output)/,
  /^git ls-remote (--get-url origin|--heads origin( '[\w/*-]+')?)$/,
  new RegExp(`^git fetch origin (main|overnight/${TASK})$`),
  new RegExp(`^git switch (-c )?overnight/${TASK}( origin/main)?$`),
  /^node (-v|-p process\.env\.OVERNIGHT_LOOP|\.claude\/overnight\/check\.mjs)$/,
  /^npm (ci|test( -- --ci)?|run (typecheck|lint|check:docs))$/,
  /^npx jest( --ci)? [\w.][\w./-]*( -t ("[^"$]*"|'[^']*'))?$/,
  /^rm \.overnight\/[\w.-]+\.tsx?$/, // its own throwaway experiments
  /^gh pr (list|view|checks|diff)\b/,
  new RegExp(`^gh api "${REPO}\\?[\\w=&:/.-]*"$`),
  // Opening a pull request: only from an overnight branch, into main, with the text it wrote.
  new RegExp(
    `^gh pr create --base main --head overnight/${TASK} --title "[^"$]*" --body-file \\.overnight/${TASK}\\.pr\\.md$`,
  ),
  new RegExp(
    `^gh api ${REPO} -f title="[^"$]*" -f head=overnight/${TASK} -f base=main -F body=@\\.overnight/${TASK}\\.pr\\.md$`,
  ),
];
// One plain command: nothing chained, redirected, escaped or substituted.
const isPlain = (command) =>
  !/[`\\\n]|\$[({]/.test(command) && !/[;&|<>]/.test(command.replace(/"[^"]*"|'[^']*'/g, ''));
const onlyReads = (command) => isPlain(command) && /^(cat|head|tail|ls|grep|wc) /.test(command);

// For the coder. Words count only where a command starts, so a message or file that mentions one is fine.
const START = String.raw`(^|[;&|(]\s*)(\w+=\S+\s+)*((npx|npm exec|env|timeout \S+)\s+(-\S+\s+)*)?`;
const RISKY = [
  /\bgit(\s+(-[cC]\s+("[^"]*"|'[^']*'|\S+)|--?[\w-]+(=\S+)?))*\s+(push|send-pack|clean|update-ref|config|remote)\b/i,
  /\bgit\b.*(reset.*--hard|branch.* -D)/,
  new RegExp(`${START}(sudo|curl|wget|vercel|eas|supabase|psql|claude|yarn|pnpm)\\b`, 'm'),
  /\bnpm +(publish|install|i|add|update|uninstall|remove|audit fix)\b|\bexpo install\b/,
  /\brm +-\w*[rf]/,
  /OVERNIGHT_LOOP=/,
];

function checkPush(command) {
  const branch = command.match(/^git push -u origin (\S+)$/)?.[1];
  if (!branch || !BRANCH.test(branch))
    block('the only push allowed is "git push -u origin overnight/<task>".');
  const passedFile = join(
    git('rev-parse', '--absolute-git-dir'),
    'overnight',
    `${branch.replace('/', '-')}.passed`,
  );
  const passed = existsSync(passedFile) && readFileSync(passedFile, 'utf8');
  if (passed !== git('rev-parse', branch)) block('this commit has not passed check.mjs.');
  for (const kind of ['review', 'security']) {
    const file = join(root, '.overnight', `${branch.replace('overnight/', '')}.${kind}.md`);
    const verdict = existsSync(file) ? readFileSync(file, 'utf8') : '';
    // Accept the line as a bullet or in bold, but not "Not Approved".
    const lines = verdict.split('\n').map((line) => line.replace(/[*`]|^\s*-\s/g, '').trim());
    const approved = lines.includes(`Approved: ${passed}`);
    if (!approved || /\bFAIL(ED)?\b|^\W*Needs owner/m.test(verdict)) {
      block(`the ${kind} step has not approved this commit.`);
    }
  }
  const waiting = git('ls-remote', '--heads', 'origin', 'overnight/*').split('\n').filter(Boolean);
  const alreadyThere = waiting.some((line) => line.endsWith(`refs/heads/${branch}`));
  if (!alreadyThere && waiting.length >= MAX_WAITING)
    block(`${waiting.length} branches already wait for review.`);
}

try {
  const call = JSON.parse(readFileSync(0, 'utf8'));
  const { tool_name: tool, tool_input: input } = call;
  // Only subagents have an agent_id. Any subagent that isn't security gets the coder's limits.
  const role = !call.agent_id
    ? 'lead'
    : call.agent_type === 'overnight-security'
      ? 'security'
      : 'coder';
  if (tool === 'Bash') {
    const command = input.command.trim();
    if (role === 'security') block('the security reviewer only reads.');
    if (role === 'lead') {
      if (/^git push\b/.test(command)) checkPush(command);
      else if (
        !onlyReads(command) &&
        !(isPlain(command) && LEAD.some((rule) => rule.test(command)))
      )
        block('the lead may only run the single commands listed in guard.mjs.');
    } else {
      const withoutMessage = command.replace(/ (-a?m|--message)[ =]("[^"`$]*"|'[^']*')/g, '');
      if (/\.overnight\b|\.claude\/|\.git\/|\bgh\b/i.test(withoutMessage) && !onlyReads(command))
        block('the loop itself, its notes and publishing are off limits to the coder.');
      if (RISKY.some((rule) => rule.test(withoutMessage)))
        block('this command could have effects outside the branch.');
    }
  } else if (tool.startsWith('mcp__')) {
    // Connected services: read GitHub and open a pull request, nothing else.
    const opensPullRequest =
      role === 'lead' &&
      tool === 'mcp__github__create_pull_request' &&
      input.base === 'main' &&
      BRANCH.test(input.head);
    if (!opensPullRequest && !/^mcp__github__(get_|list_|search_|pull_request_read$)/.test(tool)) {
      block('connected services are off overnight.');
    }
  } else {
    const path = relative(root, resolve(root, input.file_path ?? input.notebook_path ?? ''));
    const file = path.replaceAll('\\', '/').toLowerCase();
    if (file.startsWith('..') || isProtected(file)) block(`${file} is protected.`);
    const isNote = file.startsWith('.overnight/');
    const isSecurityResult = isNote && file.endsWith('.security.md');
    const allowed = {
      lead: isNote && !isSecurityResult && !file.endsWith('.diff'), // checklist, log and review
      coder: !isNote, // code and tests
      security: isSecurityResult,
    };
    if (!allowed[role]) block(`the ${role} may not write ${file}.`);
  }
} catch (error) {
  block(`the guard itself failed (${error.message}).`);
}
