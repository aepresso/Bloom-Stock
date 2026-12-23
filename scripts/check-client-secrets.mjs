// Constitution Principle VI: secrets stay server-side.
//
// 1. Expo inlines every EXPO_PUBLIC_* value into the shipped JavaScript, so no EXPO_PUBLIC_*
//    variable may be named like a secret (...KEY, ...SECRET, ...TOKEN, ...PASSWORD) in code or
//    env templates. Supabase's anon/publishable key is public by design and is allowed.
// 2. The built web bundle in dist/ must not contain known secret-key formats.
//    Run `npm run build:web` first; a missing dist/ is an error, not a pass.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const SELF = 'scripts/check-client-secrets.mjs';
const SECRET_NAMED_PUBLIC_VAR = /EXPO_PUBLIC_[A-Z0-9_]*(?:KEY|SECRET|TOKEN|PASSWORD)\b/g;
const PUBLIC_BY_DESIGN = /EXPO_PUBLIC_SUPABASE_(?:ANON|PUBLISHABLE)_KEY$/;
const KEY_FORMATS = [
  ['OpenRouter key', /sk-or-v1-[A-Za-z0-9]{20,}/],
  ['Anthropic key', /sk-ant-[A-Za-z0-9_-]{20,}/],
  ['OpenAI key', /sk-proj-[A-Za-z0-9_-]{20,}/],
  ['Supabase secret key', /sb_secret_[A-Za-z0-9_-]{10,}/],
];

const problems = [];

const sourceFiles = execFileSync(
  'git',
  ['ls-files', '*.ts', '*.tsx', '*.js', '*.jsx', '*.mjs', '*.cjs', '.env*'],
  { encoding: 'utf8' },
)
  .split('\n')
  .filter((f) => f && f !== SELF);

for (const file of sourceFiles) {
  for (const [name] of readFileSync(file, 'utf8').matchAll(SECRET_NAMED_PUBLIC_VAR)) {
    if (!PUBLIC_BY_DESIGN.test(name)) {
      problems.push(`${file}: ${name} would be inlined into the client bundle`);
    }
  }
}

if (!existsSync('dist')) {
  console.error('dist/ not found. Run `npm run build:web` before this check.');
  process.exit(1);
}
for (const rel of readdirSync('dist', { recursive: true })) {
  const path = join('dist', rel);
  if (!statSync(path).isFile() || !/\.(js|html|json|map|txt)$/.test(path)) continue;
  const text = readFileSync(path, 'utf8');
  for (const [label, pattern] of KEY_FORMATS) {
    if (pattern.test(text)) problems.push(`${path}: contains what looks like an ${label}`);
  }
}

if (problems.length > 0) {
  console.error(`Client secret check failed (${problems.length}):`);
  for (const p of problems) console.error(`  ${p}`);
  process.exit(1);
}
console.log('No secret-named EXPO_PUBLIC_* variables and no key formats in dist/.');
