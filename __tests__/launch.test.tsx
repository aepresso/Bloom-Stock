// The whole launch, from the root layout: saved data that can't be read stops the app, and
// "Try again" opens it once the data is readable.

import 'react-native-gesture-handler/jestSetup';

import AsyncStorage from '@react-native-async-storage/async-storage';
import TestRenderer, { act } from 'react-test-renderer';

import RootLayout from '@/app/_layout';
import { STORAGE_KEYS } from '@/lib/storage';

jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual('react-native-safe-area-context/jest/mock').default
);

// Stands in for the screens: lists the customers the store loaded.
jest.mock('expo-router', () => {
  const { Text } = jest.requireActual('react-native');
  const { useStore } = jest.requireActual('@/lib/store');
  const Stack = () => (
    <Text>
      {useStore()
        .orders.map((o: { customerName: string }) => o.customerName)
        .join()}
    </Text>
  );
  Stack.Screen = () => null;
  return { Stack };
});

const ORDERS = JSON.stringify([
  { id: 'o1', customerName: 'Jane', status: 'active', dueDate: '2026-06-10', flowers: [] },
]);

let app: TestRenderer.ReactTestRenderer;
const screen = () => JSON.stringify(app.toJSON());
const tryAgain = () =>
  act(async () => app.root.findByProps({ accessibilityRole: 'button' }).props.onPress());

beforeEach(async () => {
  await AsyncStorage.clear();
  await AsyncStorage.setItem(STORAGE_KEYS.schemaVersion, '1');
  await AsyncStorage.setItem(STORAGE_KEYS.orders, ORDERS);
});

afterEach(() => act(async () => app.unmount()));

const launch = () =>
  act(async () => {
    app = TestRenderer.create(<RootLayout />);
  });

it('opens saved orders', async () => {
  await launch();
  expect(screen()).toContain('Jane');
});

it.each([
  ['orders', STORAGE_KEYS.orders, ORDERS],
  ['schema version', STORAGE_KEYS.schemaVersion, '1'],
])('stops on an unreadable %s until trying again works', async (_, key, readable) => {
  await AsyncStorage.setItem(key, '{');
  await launch();
  expect(screen()).toContain("Couldn't open saved data");

  await tryAgain();
  expect(screen()).toContain("Couldn't open saved data");
  expect(await AsyncStorage.getItem(key)).toBe('{');

  await AsyncStorage.setItem(key, readable);
  await tryAgain();
  expect(screen()).toContain('Jane');
});
