// Fails if a relative link in any tracked Markdown file points to a file that doesn't exist.
// CLAUDE.md requires docs to link the files they relate to (that's how Obsidian and graphify
// map the project), so a broken link is a broken relationship. Links inside code blocks and
// inline code are examples, not links, and are skipped.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';

const files = execFileSync('git', ['ls-files', '*.md'], { encoding: 'utf8' })
  .split('\n')
  .filter(Boolean);

// [text](<path with (parens)>) or [text](path)
const LINK = /\]\(<([^>]+)>\)|\]\(([^)\s]+)\)/g;
const broken = [];

for (const file of files) {
  const text = readFileSync(file, 'utf8')
    .replace(/```[\s\S]*?```/g, '')
    .replace(/`[^`\n]*`/g, '');
  for (const match of text.matchAll(LINK)) {
    const target = (match[1] ?? match[2]).split('#')[0];
    if (!target || /^[a-z][a-z0-9+.-]*:/i.test(target)) continue; // in-page anchor or URL
    const resolved = normalize(join(dirname(file), decodeURI(target)));
    if (!existsSync(resolved)) broken.push(`${file} -> ${target}`);
  }
}

if (broken.length > 0) {
  console.error(`Broken links (${broken.length}):\n${broken.map((b) => `  ${b}`).join('\n')}`);
  process.exit(1);
}
console.log(`Checked links in ${files.length} Markdown files: all resolve.`);
