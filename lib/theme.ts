// Design tokens (SPEC.md §8). Single source of truth for palette + typography so
// screens/components never hardcode hex values. Applied consistently in T053.
//
// 002-ui-redesign: `palette` is replaced by `lightPalette`/`darkPalette` (same key
// set, see ThemeTokens) so every screen migrates from a static import to
// `useTheme()` (lib/theme-context.tsx) with a one-line rename. Dark values are
// hand-tuned, not mechanically inverted, so status colors keep proper contrast on
// dark surfaces (FR-009).

export type ThemeMode = 'light' | 'dark' | 'system';

export type ThemeTokens = {
  background: string;
  surface: string;
  primary: string;
  accent: string;
  success: string;
  warning: string;
  danger: string;
  textPrimary: string;
  textSecondary: string;
  border: string;
  progressTrack: string;
  flowerCard: string;
};

// 003-restyle: "bucket tags" direction. The app should read like the paper tags on
// flower buckets in a cooler: plain paper, dark ink, and color only where it carries
// status. Three status colors replace the old green/yellow/red traffic lights:
//   primary (florist-tape olive) = ready / the action to take
//   warning (kraft)               = partly covered
//   danger  (peony)               = short, overdue
// `accent` and `success` stay in the token set for existing call sites but now alias
// the status colors instead of adding decorative ones.
export const lightPalette: ThemeTokens = {
  background: '#F1F3F1', // cooler: a faint cool grey-green, deliberately not cream
  surface: '#FFFFFF', // tag paper
  primary: '#55692A', // florist-tape olive; 5.7:1 on white
  accent: '#55692A',
  success: '#55692A',
  warning: '#8A6526', // kraft; 5.1:1 on white
  danger: '#AE2F67', // peony; 6.0:1 on white
  textPrimary: '#1C1D1B',
  textSecondary: '#63665F',
  border: '#DCE0DA',
  progressTrack: '#E6E9E4',
  flowerCard: '#F6F7F5', // quiet selected/raised fill, not a tint
};

export const darkPalette: ThemeTokens = {
  background: '#121412',
  surface: '#1B1E1B',
  primary: '#A9C26B',
  accent: '#A9C26B',
  success: '#A9C26B',
  warning: '#D8B06A',
  danger: '#F27FB0',
  textPrimary: '#ECEDEA',
  textSecondary: '#A3A79F',
  border: '#2E322D',
  progressTrack: '#272B26',
  flowerCard: '#232722',
};

// One family: the device's own UI face (SF Pro on iPhone and iPad). It needs no font
// download, works offline, and makes the Home Screen app feel native. Personality
// comes from how numbers are set (see `numeric`), not from a display face.
// On native, `undefined` means the platform default; on web a CSS stack is needed.
const SYSTEM_STACK =
  "-apple-system, BlinkMacSystemFont, 'SF Pro Text', system-ui, 'Segoe UI', Roboto, sans-serif";
const isWeb = typeof document !== 'undefined';

export const typography = {
  display: isWeb ? SYSTEM_STACK : undefined,
  body: isWeb ? SYSTEM_STACK : undefined,
} as const;

/**
 * Stem counts are the loudest thing on every screen: heavy, tabular figures, like
 * the number on a bucket tag. Spread into a Text style.
 */
export const numeric = {
  fontVariant: ['tabular-nums'] as ['tabular-nums'],
  fontWeight: '700' as const,
  letterSpacing: -0.5,
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
} as const;

// Fewer, smaller radii: grouped lists and inputs share `md`; `pill` is for status
// tags only, so shape also says "this is a status".
export const radius = {
  sm: 6,
  md: 10,
  lg: 12,
  xl: 16,
  pill: 999,
} as const;

export const fontSize = {
  caption: 12,
  body: 15,
  subtitle: 17,
  title: 22,
  header: 30,
} as const;

/**
 * Grouped-list container: a hairline border in both modes, no drop shadow. Kept as a
 * function so existing call sites keep working.
 */
export function cardElevation(theme: ThemeTokens) {
  return {
    borderWidth: 1,
    borderColor: theme.border,
  };
}
