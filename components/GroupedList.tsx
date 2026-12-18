// Grouped list parts for FlatList (003-restyle). Rows of a FlatList render as one
// continuous sheet of paper: a rounded top cap, rows with side borders and hairline
// dividers, and a rounded bottom cap. This replaces the stack of separate shadowed
// cards, so a long list scrolls as one surface and the row content carries the eye.
//
// Usage:
//   const g = useGroupedList();
//   <FlatList
//     ListHeaderComponent={data.length ? g.Top : null}
//     ListFooterComponent={data.length ? g.Bottom : null}
//     ItemSeparatorComponent={g.Separator}
//     renderItem={() => <View style={g.row}>…</View>}
//   />

import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { radius, spacing, type ThemeTokens } from '@/lib/theme';
import { useTheme } from '@/lib/theme-context';

export function useGroupedList() {
  const theme = useTheme();
  return useMemo(() => {
    const styles = createStyles(theme);
    const Top = () => <View style={styles.top} />;
    const Bottom = () => <View style={styles.bottom} />;
    const Separator = () => (
      <View style={styles.separatorWrap}>
        <View style={styles.separator} />
      </View>
    );
    return { Top, Bottom, Separator, row: styles.row };
  }, [theme]);
}

function createStyles(theme: ThemeTokens) {
  const edge = {
    backgroundColor: theme.surface,
    borderColor: theme.border,
    borderLeftWidth: 1,
    borderRightWidth: 1,
  };
  return StyleSheet.create({
    top: {
      ...edge,
      height: spacing.xs,
      borderTopWidth: 1,
      borderTopLeftRadius: radius.lg,
      borderTopRightRadius: radius.lg,
    },
    bottom: {
      ...edge,
      height: spacing.xs,
      borderBottomWidth: 1,
      borderBottomLeftRadius: radius.lg,
      borderBottomRightRadius: radius.lg,
    },
    separatorWrap: { ...edge, height: StyleSheet.hairlineWidth, paddingHorizontal: spacing.lg },
    separator: { flex: 1, backgroundColor: theme.border },
    row: { ...edge, paddingVertical: spacing.md, paddingHorizontal: spacing.lg },
  });
}
