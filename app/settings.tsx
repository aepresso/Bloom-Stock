// Settings, opened from the gear on Today. Holds preferences she sets once and rarely
// revisits, so they don't take up room in the tab bar.

import { ScrollView, StyleSheet, Text } from 'react-native';

import { Segmented } from '@/components/forms';
import { fontSize, spacing, typography, type ThemeMode, type ThemeTokens } from '@/lib/theme';
import { useTheme, useThemeMode } from '@/lib/theme-context';

const MODES: { value: ThemeMode; label: string }[] = [
  { value: 'system', label: 'Auto' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

export default function SettingsScreen() {
  const styles = createStyles(useTheme());
  const { preference, setPreference } = useThemeMode();
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Segmented label="Appearance" options={MODES} value={preference} onChange={setPreference} />
      <Text style={styles.hint}>Auto matches your device.</Text>
    </ScrollView>
  );
}

function createStyles(theme: ThemeTokens) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background },
    content: { padding: spacing.lg },
    hint: {
      fontFamily: typography.body,
      fontSize: fontSize.caption + 1,
      color: theme.textSecondary,
      marginTop: -spacing.sm,
    },
  });
}
