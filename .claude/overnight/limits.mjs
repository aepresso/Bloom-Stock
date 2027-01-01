// The overnight loop's limits, in one place. Explained in docs/overnight.md
export const MAX_WAITING = 3; // overnight branches waiting for review, so also the most per night
export const MAX_ATTEMPTS = 4; // check runs per task
export const MAX_APP_LINES = 300; // added + removed, not counting tests and Markdown
export const MAX_TOTAL_LINES = 600; // everything
export const MAX_FILES = 10;

export const BRANCH = /^overnight\/[a-z0-9-]+$/;

// Changing these can affect saved data, deployment, the checks, or the limits themselves.
// Names are compared in lowercase, because a Mac treats both spellings as the same file.
export const PROTECTED = [
  /^lib\/(storage|store|images)\.tsx?$/,
  /^__tests__\/storage-migration\.test\.ts$/,
  /^types\//,
  /^(\.git|\.github|\.claude|\.specify|vendor|scripts|node_modules|supabase)\//,
  /^(package(-lock)?|eas|tsconfig)\.json$/,
  /^(vercel|eslint\.config|babel\.config|metro\.config|jest\.(setup|config))\.\w+$/,
  /^\.(gitignore|gitattributes|npmrc|nvmrc)$/,
  /^(app\.config\.ts|claude\.md|docs\/overnight\.md)$/,
  /(^|\/)\.env/,
];
export const isProtected = (file) => PROTECTED.some((rule) => rule.test(file.toLowerCase()));
