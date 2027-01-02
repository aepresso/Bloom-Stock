// Shown instead of the app when saved data can't be read. Carrying on with empty lists would
// save them over the user's only copy (see lib/store.tsx).

import { Pressable, StyleSheet, Text, View } from 'react-native';

import { fontSize, radius, spacing, typography, type ThemeTokens } from '@/lib/theme';
import { useTheme } from '@/lib/theme-context';

export function LoadFailed({ onRetry }: { onRetry: () => void }) {
  const styles = createStyles(useTheme());
  return (
    <View style={styles.screen}>
      <Text style={styles.title} accessibilityRole="header">
        Couldn&apos;t open saved data
      </Text>
      <Text style={styles.message}>
        BloomStock can&apos;t read what&apos;s saved on this device. It won&apos;t save anything until
        it can, so nothing gets overwritten. Try again, or close the app and open it again.
      </Text>
      <Text style={styles.message}>
        Don&apos;t clear the app&apos;s data or your browsing data. That would erase any orders and
        stock saved here.
      </Text>
      <Pressable style={styles.button} onPress={onRetry} accessibilityRole="button">
        <Text style={styles.buttonText}>Try again</Text>
      </Pressable>
    </View>
  );
}

function createStyles(theme: ThemeTokens) {
  return StyleSheet.create({
    screen: {
      flex: 1,
      justifyContent: 'center',
      gap: spacing.md,
      padding: spacing.xl,
      backgroundColor: theme.background,
    },
    title: {
      fontFamily: typography.display,
      fontSize: fontSize.title,
      fontWeight: '700',
      color: theme.textPrimary,
    },
    message: {
      maxWidth: 480,
      fontFamily: typography.body,
      fontSize: fontSize.body,
      lineHeight: 22,
      color: theme.textSecondary,
    },
    button: {
      alignSelf: 'flex-start',
      minHeight: 44,
      justifyContent: 'center',
      marginTop: spacing.sm,
      paddingHorizontal: spacing.xl,
      borderRadius: radius.md,
      backgroundColor: theme.primary,
    },
    buttonText: {
      fontFamily: typography.body,
      fontSize: fontSize.body,
      fontWeight: '600',
      color: theme.surface,
    },
  });
}
