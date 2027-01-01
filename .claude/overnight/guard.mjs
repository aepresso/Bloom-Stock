// Runs before every tool call (see .claude/settings.json). Exit code 2 blocks the call.
// It only acts when OVERNIGHT_LOOP=1, so normal sessions are unaffected.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

import { BRANCH, MAX_WAITING, isProtected } from './limits.mjs';

if (process.env.OVERNIGHT_LOOP !== '1') process.exit(0);

const block = (reason) => {
  console.error(
    `Blocked by the overnight guard: ${reason} Do not work around it. Report it and move on.`,
  );
  process.exit(2);
};

const root = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();

const RISKY = [
  /\bgit\b.*\b(push|clean|update-ref|config|(?<!-)remote)\b/i,
  /\bgit\b.*(reset.*--hard|branch.* -D)/,
  // Opening a pull request needs the REST form in cloud sessions. Merging uses a different path.
  /\bgh\b(?! pr (create|list|view|checks)\b| api repos\/[\w.-]+\/[\w.-]+\/pulls -)/,
  /\brm +-\w*[rf]/,
  /\b(sudo|curl|wget|vercel|eas|supabase|psql)\b/,
  /\bnpm +(publish|install|i|add|update)\b/,
  /\.git\/overnight|OVERNIGHT_LOOP=|\bunset\b/,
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
    if (!verdict.includes(`Approved: ${passed}`) || /\bFAIL\b/.test(verdict)) {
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
    if (/\.security\.md/.test(command)) block('only the security reviewer touches its result.');
    if (role === 'coder' && /\.overnight\b|check\.mjs|\bgit push\b|\bgh\b/.test(command)) {
      block('checking, reviewing and publishing belong to the lead.');
    }
    if (/^git push\b/.test(command)) checkPush(command);
    else if (RISKY.some((rule) => rule.test(command)))
      block('this command could have effects outside the branch.');
  } else if (tool.startsWith('mcp__')) {
    // Connected services: read GitHub and open a pull request, nothing else.
    if (!/^mcp__github__(get_|list_|search_|pull_request_read$|create_pull_request$)/.test(tool)) {
      block('connected services are off overnight.');
    }
  } else {
    const path = relative(root, resolve(root, input.file_path ?? input.notebook_path ?? ''));
    const file = path.replaceAll('\\', '/');
    if (file.startsWith('..') || isProtected(file)) block(`${file} is protected.`);
    const isNote = file.startsWith('.overnight/');
    const isSecurityResult = isNote && file.endsWith('.security.md');
    const allowed = {
      lead: isNote && !isSecurityResult, // checklist, log and review
      coder: !isNote, // code and tests
      security: isSecurityResult,
    };
    if (!allowed[role]) block(`the ${role} may not write ${file}.`);
  }
} catch (error) {
  block(`the guard itself failed (${error.message}).`);
}
