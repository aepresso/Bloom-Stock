// Adaptive 5-tab navigator (SPEC.md §3). iPhone gets a bottom tab bar; iPad gets a
// left sidebar — one layout, switched on width (a tablet-width window), using the
// headless `expo-router/ui` Tabs so we control the bar's position/orientation
// directly instead of maintaining two navigators.
//
// 002-ui-redesign: also hosts the always-reachable theme control (FR-005) — a
// compact cycle button placed in this persistent chrome rather than a dedicated
// settings screen, per product decision (spec.md Assumptions).

import { router } from 'expo-router';
import { Tabs, TabList, TabSlot, TabTrigger, type TabTriggerSlotProps } from 'expo-router/ui';
import { forwardRef, useState } from 'react';
import {
  Animated,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme, useThemeMode } from '@/lib/theme-context';
import { spacing, typography, radius, fontSize, type ThemeMode, type ThemeTokens } from '@/lib/theme';

type QuickAction = { key: string; label: string; detail: string; onPress: () => void };

type TabDef = { name: string; href: string; label: string };

// Flow redesign: Home dashboard is the landing tab; the Stock tab is dissolved —
// stocking is an *action* (FAB / Home quick actions → pushed /stock-in route) and
// receipt history now lives under Inventory. Archive stays reachable from Orders.
const TABS: TabDef[] = [
  // 003-restyle: words, not emoji. Four short labels fit the bar at 11pt and read
  // faster than pictograms; the active tab gets a bar above its label.
  { name: 'home', href: '/home', label: 'Today' },
  { name: 'shopping-list', href: '/shopping-list', label: 'Shopping' },
  { name: 'orders', href: '/orders', label: 'Orders' },
  { name: 'inventory', href: '/inventory', label: 'Inventory' },
];

const NEXT_MODE: Record<ThemeMode, ThemeMode> = {
  system: 'light',
  light: 'dark',
  dark: 'system',
};
const MODE_LABEL: Record<ThemeMode, string> = { system: 'Auto', light: 'Light', dark: 'Dark' };

/** Compact, always-reachable Light/Dark/System cycle button (FR-005). */
function ThemeToggle({ vertical, styles }: { vertical: boolean; styles: Styles }) {
  const { preference, setPreference } = useThemeMode();
  return (
    <Pressable
      onPress={() => setPreference(NEXT_MODE[preference])}
      style={[styles.themeToggle, vertical && styles.themeToggleVertical]}
      hitSlop={8}
    >
      <Text style={styles.themeToggleLabel} numberOfLines={1}>
        {vertical ? `Appearance: ${MODE_LABEL[preference]}` : MODE_LABEL[preference]}
      </Text>
    </Pressable>
  );
}

/**
 * Raised center "+" on the iPhone bottom bar (inspired by REFERENCE/ — Cronometer's
 * oversized center tab). Tapping it pops up an animated grid of the two highest-
 * frequency actions (New order, Add receipt) instead of forcing a tab switch first.
 */
function QuickActionFab({ styles }: { styles: Styles }) {
  const [visible, setVisible] = useState(false);
  const [scale] = useState(() => new Animated.Value(0.8));
  const [opacity] = useState(() => new Animated.Value(0));

  const open = () => {
    setVisible(true);
    scale.setValue(0.8);
    opacity.setValue(0);
    Animated.parallel([
      Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 16, bounciness: 8 }),
      Animated.timing(opacity, { toValue: 1, duration: 150, useNativeDriver: true }),
    ]).start();
  };

  const close = () => setVisible(false);

  const actions: QuickAction[] = [
    {
      key: 'new-order',
      label: 'New order',
      detail: 'Customer, date and flowers',
      onPress: () => {
        close();
        router.push('/order/new');
      },
    },
    {
      key: 'add-receipt',
      label: 'Add receipt',
      detail: 'Photo and the flowers you bought',
      onPress: () => {
        close();
        router.push('/stock-in?action=camera');
      },
    },
  ];

  return (
    <>
      <Pressable style={styles.fab} onPress={open} hitSlop={8}>
        <Text style={styles.fabIcon}>+</Text>
      </Pressable>

      <Modal visible={visible} transparent animationType="fade" onRequestClose={close}>
        <Pressable style={styles.fabBackdrop} onPress={close}>
          <Animated.View style={[styles.fabSheet, { opacity, transform: [{ scale }] }]}>
            {actions.map((a) => (
              <Pressable key={a.key} style={styles.fabAction} onPress={a.onPress}>
                <Text style={styles.fabActionLabel}>{a.label}</Text>
                <Text style={styles.fabActionDetail}>{a.detail}</Text>
              </Pressable>
            ))}
          </Animated.View>
        </Pressable>
      </Modal>
    </>
  );
}

/** A single tab button. `isVertical` lays it out for the iPad sidebar. */
const TabButton = forwardRef<
  View,
  TabTriggerSlotProps & { label: string; isVertical: boolean; styles: Styles }
>(({ label, isVertical, isFocused, styles, ...props }, ref) => (
  <Pressable
    ref={ref}
    {...props}
    style={[
      styles.tabButton,
      isVertical && styles.tabButtonVertical,
      isFocused && styles.tabButtonFocused,
    ]}
  >
    {!isVertical ? <View style={[styles.tabMarker, isFocused && styles.tabMarkerFocused]} /> : null}
    <Text
      style={[
        styles.tabLabel,
        isVertical && styles.tabLabelVertical,
        isFocused && styles.tabLabelFocused,
      ]}
      numberOfLines={1}
    >
      {label}
    </Text>
  </Pressable>
));
TabButton.displayName = 'TabButton';

export default function TabsLayout() {
  const theme = useTheme();
  const styles = createStyles(theme);
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  // Treat genuinely tablet-sized windows as "sidebar" mode.
  const isWide = (Platform.OS === 'ios' && Platform.isPad) || width >= 768;

  const triggers = TABS.map((t) => (
    <TabTrigger key={t.name} name={t.name} href={t.href as never} asChild>
      <TabButton label={t.label} isVertical={isWide} styles={styles} />
    </TabTrigger>
  ));
  // Bottom bar only: split 2-and-2 around the raised center "+" (REFERENCE/ pattern).
  const leftTriggers = triggers.slice(0, 2);
  const rightTriggers = triggers.slice(2);

  return (
    <Tabs style={[styles.root, isWide && styles.rootWide]}>
      {isWide ? (
        // iPad: persistent left sidebar + content fills the rest.
        <>
          <TabList style={[styles.sidebar, { paddingTop: insets.top + spacing.lg }]}>
            <Text style={styles.sidebarBrand}>BloomStock</Text>
            {triggers}
            <View style={styles.sidebarFooter}>
              <ThemeToggle vertical styles={styles} />
            </View>
          </TabList>
          <View style={styles.content}>
            <TabSlot />
          </View>
        </>
      ) : (
        // iPhone: content above, bottom tab bar.
        <>
          <View style={styles.content}>
            <TabSlot />
          </View>
          <TabList style={[styles.bottomBar, { paddingBottom: insets.bottom || spacing.sm }]}>
            {leftTriggers}
            <QuickActionFab styles={styles} />
            {rightTriggers}
            <ThemeToggle vertical={false} styles={styles} />
          </TabList>
        </>
      )}
    </Tabs>
  );
}

type Styles = ReturnType<typeof createStyles>;

function createStyles(theme: ThemeTokens) {
  return StyleSheet.create({
    root: { flex: 1, flexDirection: 'column', backgroundColor: theme.background },
    rootWide: { flexDirection: 'row' },
    content: { flex: 1, backgroundColor: theme.background },

    bottomBar: {
      flexDirection: 'row',
      backgroundColor: theme.surface,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.border,
    },
    sidebar: {
      width: 220,
      flexDirection: 'column',
      backgroundColor: theme.surface,
      borderRightWidth: StyleSheet.hairlineWidth,
      borderRightColor: theme.border,
      paddingHorizontal: spacing.sm,
      gap: spacing.xs,
    },
    sidebarBrand: {
      fontFamily: typography.display,
      fontSize: 20,
      fontWeight: '700',
      letterSpacing: -0.4,
      color: theme.textPrimary,
      paddingHorizontal: spacing.md,
      marginBottom: spacing.xl,
    },
    sidebarFooter: {
      marginTop: 'auto',
      paddingBottom: spacing.lg,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.border,
      paddingTop: spacing.md,
    },

    tabButton: { flex: 1, alignItems: 'center', justifyContent: 'flex-start', paddingBottom: spacing.sm },
    tabButtonVertical: {
      flex: 0,
      flexDirection: 'row',
      justifyContent: 'flex-start',
      paddingVertical: spacing.md,
      paddingHorizontal: spacing.md,
      borderRadius: radius.md,
    },
    tabButtonFocused: {},
    // Bottom bar: a short bar above the active label, flush with the bar's top edge.
    tabMarker: { width: 24, height: 3, borderRadius: 2, marginBottom: spacing.sm + 2 },
    tabMarkerFocused: { backgroundColor: theme.primary },
    tabLabel: {
      fontFamily: typography.body,
      fontSize: 13,
      fontWeight: '500',
      color: theme.textSecondary,
    },
    tabLabelVertical: { fontSize: 15 },
    tabLabelFocused: { color: theme.textPrimary, fontWeight: '700' },

    themeToggle: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'flex-start',
      paddingTop: spacing.sm + 5,
      paddingBottom: spacing.sm,
    },
    themeToggleVertical: {
      flex: 0,
      flexDirection: 'row',
      justifyContent: 'flex-start',
      paddingVertical: spacing.md,
      paddingHorizontal: spacing.md,
      borderRadius: radius.md,
    },
    themeToggleLabel: {
      fontFamily: typography.body,
      fontSize: 13,
      color: theme.textSecondary,
    },

    fab: {
      width: 48,
      height: 48,
      borderRadius: 24,
      marginTop: spacing.xs,
      marginHorizontal: spacing.xs,
      backgroundColor: theme.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    fabIcon: { color: theme.surface, fontSize: 28, lineHeight: 30, fontWeight: '300', marginTop: -2 },
    fabBackdrop: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.35)',
      justifyContent: 'flex-end',
    },
    fabSheet: {
      backgroundColor: theme.surface,
      borderTopLeftRadius: radius.xl,
      borderTopRightRadius: radius.xl,
      paddingTop: spacing.sm,
      paddingBottom: spacing.xl * 1.5,
      paddingHorizontal: spacing.lg,
    },
    fabAction: {
      paddingVertical: spacing.lg,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: theme.border,
    },
    fabActionLabel: {
      fontFamily: typography.body,
      fontSize: fontSize.subtitle,
      fontWeight: '600',
      color: theme.textPrimary,
    },
    fabActionDetail: {
      fontFamily: typography.body,
      fontSize: fontSize.caption + 1,
      color: theme.textSecondary,
      marginTop: 2,
    },
  });
}
