// Root navigator. Runs storage migrations once at launch (research.md §4) before
// any domain screen reads data, then exposes the two route groups: the adaptive
// tab group `(tabs)` and the modal-ish `order/` stack (wizard + detail).

import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as SystemUI from 'expo-system-ui';

import { LoadFailed } from '@/components/LoadFailed';
import { runMigrations } from '@/lib/storage';
import { StoreProvider } from '@/lib/store';
import { typography } from '@/lib/theme';
import { ThemeProvider, useTheme, useThemeMode } from '@/lib/theme-context';

function LoadingScreen() {
  const theme = useTheme();
  return (
    <View
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: theme.background,
      }}
    >
      <ActivityIndicator color={theme.primary} />
    </View>
  );
}

type Launch = 'loading' | 'ready' | 'failed';

function ThemedApp() {
  const theme = useTheme();
  const { resolvedMode } = useThemeMode();

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(theme.background);
  }, [theme.background]);

  // Saved data is only opened once migrated. If either step fails, the app stops here, and
  // trying again repeats both.
  const [launch, setLaunch] = useState<Launch>('loading');
  useEffect(() => {
    if (launch !== 'loading') return;
    runMigrations().then(
      () => setLaunch('ready'),
      () => setLaunch('failed')
    );
  }, [launch]);
  const onLoadFailed = useCallback(() => setLaunch('failed'), []);

  if (launch === 'loading') return <LoadingScreen />;
  if (launch === 'failed') return <LoadFailed onRetry={() => setLaunch('loading')} />;

  return (
    <StoreProvider onLoadFailed={onLoadFailed}>
      <StatusBar style={resolvedMode === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.background } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="order" />
        <Stack.Screen
          name="stock-in"
          options={{
            presentation: 'modal',
            headerShown: true,
            title: 'Stock in',
            headerStyle: { backgroundColor: theme.background },
            headerTintColor: theme.primary,
            headerTitleStyle: { fontFamily: typography.display, fontWeight: '600', color: theme.textPrimary },
            headerShadowVisible: false,
          }}
        />
        <Stack.Screen
          name="archive"
          options={{
            presentation: 'modal',
            headerShown: true,
            title: 'Past orders',
            headerStyle: { backgroundColor: theme.background },
            headerTintColor: theme.primary,
            headerTitleStyle: { fontFamily: typography.display, fontWeight: '600', color: theme.textPrimary },
            headerShadowVisible: false,
          }}
        />
        <Stack.Screen
          name="settings"
          options={{
            presentation: 'modal',
            headerShown: true,
            title: 'Settings',
            headerStyle: { backgroundColor: theme.background },
            headerTintColor: theme.primary,
            headerTitleStyle: { fontFamily: typography.display, fontWeight: '600', color: theme.textPrimary },
            headerShadowVisible: false,
          }}
        />
      </Stack>
    </StoreProvider>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <ThemedApp />
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
