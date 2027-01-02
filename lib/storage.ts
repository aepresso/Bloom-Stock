// AsyncStorage helpers + schema-version migration runner (SPEC.md §7,
// data-model.md "AsyncStorage key → type map"). All persistence flows through here
// so the key strings and (de)serialization live in exactly one place.
//
// Constitution Principle I: the AsyncStorage boundary is untyped/external, so reads
// are defensive. Small preferences fall back when they can't be read. The user's own
// records never do: they are the only copy, and the next save would replace them with
// the fallback, so those reads throw instead.

import AsyncStorage from '@react-native-async-storage/async-storage';

import type { ThemeMode } from '@/lib/theme';
import type {
  DraftOrder,
  InventoryAdjustment,
  InventoryItem,
  Order,
  StockingReceipt,
} from '@/types';

export const STORAGE_KEYS = {
  orders: 'bloomstock:orders',
  inventory: 'bloomstock:inventory',
  receipts: 'bloomstock:receipts',
  adjustments: 'bloomstock:adjustments',
  draftOrder: 'bloomstock:draft_order',
  schemaVersion: 'bloomstock:schema_version',
  themePreference: 'bloomstock:theme_preference',
} as const;

/** Bump whenever a persisted shape changes; add a matching entry to MIGRATIONS. */
export const CURRENT_SCHEMA_VERSION = 1;

/**
 * Typed read. Returns `fallback` on missing key, parse failure, or any error, so only use
 * it for values that are fine to lose. Use `getList` for the user's records.
 */
export async function getItem<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (raw == null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    // Corrupt/legacy value — don't crash the app over a bad cache entry.
    return fallback;
  }
}

/** Read a saved list. Empty only if nothing was ever saved; throws if it can't be read. */
async function getList<T>(key: string): Promise<T[]> {
  const raw = await AsyncStorage.getItem(key);
  if (raw == null) return [];
  const value: unknown = JSON.parse(raw);
  if (!Array.isArray(value)) throw new Error(`${key} is not a list`);
  return value as T[];
}

/** Typed write. */
export async function setItem<T>(key: string, value: T): Promise<void> {
  await AsyncStorage.setItem(key, JSON.stringify(value));
}

/** Remove a key entirely (used for clearing the transient draft). */
export async function removeItem(key: string): Promise<void> {
  await AsyncStorage.removeItem(key);
}

// Typed convenience accessors for each domain collection. ----------------------

export const ordersStore = {
  get: () => getList<Order>(STORAGE_KEYS.orders),
  set: (orders: Order[]) => setItem(STORAGE_KEYS.orders, orders),
};

export const inventoryStore = {
  get: () => getList<InventoryItem>(STORAGE_KEYS.inventory),
  set: (items: InventoryItem[]) => setItem(STORAGE_KEYS.inventory, items),
};

export const receiptsStore = {
  get: () => getList<StockingReceipt>(STORAGE_KEYS.receipts),
  set: (receipts: StockingReceipt[]) => setItem(STORAGE_KEYS.receipts, receipts),
};

export const adjustmentsStore = {
  get: () => getList<InventoryAdjustment>(STORAGE_KEYS.adjustments),
  set: (adjustments: InventoryAdjustment[]) =>
    setItem(STORAGE_KEYS.adjustments, adjustments),
};

export const draftOrderStore = {
  get: () => getItem<DraftOrder | undefined>(STORAGE_KEYS.draftOrder, undefined),
  set: (draft: DraftOrder) => setItem(STORAGE_KEYS.draftOrder, draft),
  clear: () => removeItem(STORAGE_KEYS.draftOrder),
};

const THEME_MODES: ThemeMode[] = ['light', 'dark', 'system'];

export const themePreferenceStore = {
  get: async (): Promise<ThemeMode> => {
    const stored = await getItem<ThemeMode>(STORAGE_KEYS.themePreference, 'system');
    // Defensive: corrupt/legacy/future-incompatible values fall back to 'system'.
    return THEME_MODES.includes(stored) ? stored : 'system';
  },
  set: (mode: ThemeMode) => setItem(STORAGE_KEYS.themePreference, mode),
};

// Migration runner. -----------------------------------------------------------
//
// Each entry migrates data *from* version `index` to `index + 1`. v1 is the
// initial shape, so MIGRATIONS is empty today; future shape changes append a
// function here and bump CURRENT_SCHEMA_VERSION. Migrations run sequentially at
// launch before any domain read (research.md §4).

type Migration = () => Promise<void>;

const MIGRATIONS: Migration[] = [
  // v1 → v2 would go at index 1, etc. None yet.
];

/**
 * Run any pending migrations and persist the new schema version. Idempotent:
 * calling it when already current is a no-op. Returns the version landed on. Throws if the
 * saved version can't be read: assuming a first launch would skip migrations old data needs.
 */
export async function runMigrations(): Promise<number> {
  const raw = await AsyncStorage.getItem(STORAGE_KEYS.schemaVersion);

  // First launch: nothing to migrate, just stamp the current version.
  // Storage that refuses the write shouldn't keep the app closed: the next launch tries again.
  if (raw == null) {
    await setItem(STORAGE_KEYS.schemaVersion, CURRENT_SCHEMA_VERSION).catch(() => {});
    return CURRENT_SCHEMA_VERSION;
  }

  const stored: unknown = JSON.parse(raw);
  if (typeof stored !== 'number') throw new Error('The saved schema version is not a number');

  let version = stored;
  while (version < CURRENT_SCHEMA_VERSION) {
    const migrate = MIGRATIONS[version - 1];
    if (migrate) await migrate();
    version += 1;
    await setItem(STORAGE_KEYS.schemaVersion, version);
  }

  return version;
}
