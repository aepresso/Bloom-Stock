// Saved data that can't be read must never be replaced by an empty list (SPEC §7). It is the
// user's only copy, so the app stops and leaves it alone.

import AsyncStorage from '@react-native-async-storage/async-storage';
import TestRenderer, { act } from 'react-test-renderer';

import { CURRENT_SCHEMA_VERSION, STORAGE_KEYS, runMigrations } from '@/lib/storage';
import { StoreProvider, useStore } from '@/lib/store';

const COLLECTIONS = ['orders', 'inventory', 'receipts', 'adjustments'] as const;
const UNREADABLE = '[{"id":"o1","customerName":"Ja';

let store: ReturnType<typeof useStore>;
let renderer: TestRenderer.ReactTestRenderer | undefined;
const onLoadFailed = jest.fn();

function Probe() {
  store = useStore();
  return null;
}

const openApp = () =>
  act(async () => {
    renderer = TestRenderer.create(
      <StoreProvider onLoadFailed={onLoadFailed}>
        <Probe />
      </StoreProvider>
    );
  });

/** Changes all four collections, so each one would be saved. */
const changeEverything = () =>
  act(async () => {
    store.confirmReceipt({ imageUri: '', items: [{ flowerId: 'rose', quantity: 5 }] });
    store.adjustInventory('rose', -1, 'damaged');
    store.createOrder({
      customerName: 'New',
      dueDate: '2026-06-10',
      deliveryType: 'delivery',
      paymentStatus: 'paid',
      flowers: [{ flowerId: 'rose', quantity: 1, fulfilledQuantity: 0 }],
    });
  });

/** Makes reading one key fail, as a device error would, without touching what is saved. */
function failReading(key: string) {
  const read = jest.mocked(AsyncStorage.getItem).getMockImplementation()!;
  jest
    .mocked(AsyncStorage.getItem)
    .mockImplementation((k, ...rest) =>
      k === key ? Promise.reject(new Error('read failed')) : read(k, ...rest)
    );
  return () => jest.mocked(AsyncStorage.getItem).mockImplementation(read);
}

beforeEach(async () => {
  await AsyncStorage.clear();
  onLoadFailed.mockClear();
});

afterEach(async () => {
  await act(async () => renderer?.unmount());
  renderer = undefined;
});

describe.each(COLLECTIONS)('when saved %s are unreadable', (name) => {
  it.each([
    ['cut short', UNREADABLE],
    ['not a list', '{}'],
    ['null', 'null'],
  ])('%s: reports it and never saves over anything', async (_, saved) => {
    for (const other of COLLECTIONS) await AsyncStorage.setItem(STORAGE_KEYS[other], '[]');
    await AsyncStorage.setItem(STORAGE_KEYS[name], saved);

    await openApp();
    await changeEverything();

    expect(onLoadFailed).toHaveBeenCalledTimes(1);
    expect(store.hydrated).toBe(false);
    for (const other of COLLECTIONS) {
      expect(await AsyncStorage.getItem(STORAGE_KEYS[other])).toBe(other === name ? saved : '[]');
    }
  });

  it('leaves them alone when the device fails to read, and opens them on a later try', async () => {
    await AsyncStorage.setItem(STORAGE_KEYS[name], '[]');
    const stopFailing = failReading(STORAGE_KEYS[name]);
    try {
      await openApp();
      await changeEverything();
      expect(onLoadFailed).toHaveBeenCalledTimes(1);
    } finally {
      stopFailing();
    }
    expect(await AsyncStorage.getItem(STORAGE_KEYS[name])).toBe('[]');

    await act(async () => renderer!.unmount());
    await openApp();
    expect(onLoadFailed).toHaveBeenCalledTimes(1);
    expect(store.hydrated).toBe(true);
  });
});

it('opens saved records and keeps them when something is added', async () => {
  await openApp();
  await changeEverything();
  await act(async () => renderer!.unmount());

  await openApp();
  expect(store.orders.map((o) => o.customerName)).toEqual(['New']);
  await changeEverything();

  expect(onLoadFailed).not.toHaveBeenCalled();
  const saved = async (name: (typeof COLLECTIONS)[number]) =>
    JSON.parse((await AsyncStorage.getItem(STORAGE_KEYS[name]))!);
  expect(await saved('orders')).toHaveLength(2);
  expect(await saved('receipts')).toHaveLength(2);
  expect(await saved('adjustments')).toHaveLength(2);
  expect(await saved('inventory')).toMatchObject([{ flowerId: 'rose', totalStock: 8 }]);
});

it('still starts empty and saves normally on a first launch', async () => {
  await openApp();
  await changeEverything();
  expect(onLoadFailed).not.toHaveBeenCalled();
  for (const name of COLLECTIONS) {
    expect(JSON.parse((await AsyncStorage.getItem(STORAGE_KEYS[name]))!)).toHaveLength(1);
  }
});

describe('an unreadable schema version', () => {
  // Treating it as a first launch would mark old data as already migrated.
  it.each(['{', '"1"', 'null'])('%s: stops instead of stamping the current version', async (saved) => {
    await AsyncStorage.setItem(STORAGE_KEYS.schemaVersion, saved);
    await expect(runMigrations()).rejects.toThrow();
    expect(await AsyncStorage.getItem(STORAGE_KEYS.schemaVersion)).toBe(saved);
  });

  it('still opens when a first launch has no room to save it', async () => {
    jest.mocked(AsyncStorage.setItem).mockRejectedValueOnce(new Error('storage is full'));
    await expect(runMigrations()).resolves.toBe(CURRENT_SCHEMA_VERSION);
  });

  it('stops when the device fails to read it', async () => {
    await AsyncStorage.setItem(STORAGE_KEYS.schemaVersion, '1');
    const stopFailing = failReading(STORAGE_KEYS.schemaVersion);
    try {
      await expect(runMigrations()).rejects.toThrow('read failed');
    } finally {
      stopFailing();
    }
  });
});
