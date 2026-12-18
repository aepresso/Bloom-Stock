// Shopping List row (SPEC §5.1 + flow redesign). Names the flower, the deficit, and
// the earliest order driving the need. Tapping expands the row to show EVERY active
// order demanding this flower (has X of Y); tapping a line opens that order.

import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useGroupedList } from '@/components/GroupedList';
import { flowerName } from '@/data/flowers';
import type { DemandLine } from '@/lib/allocation';
import { fontSize, numeric, radius, spacing, typography, type ThemeTokens } from '@/lib/theme';
import { useTheme } from '@/lib/theme-context';

function formatDue(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function ShoppingListRow({
  flowerId,
  deficit,
  demand,
  urgent,
  expanded,
  onToggle,
  onOpenOrder,
}: {
  flowerId: string;
  deficit: number;
  demand: DemandLine[];
  /** Earliest driving order is due within ~2 days. */
  urgent: boolean;
  expanded: boolean;
  onToggle: () => void;
  onOpenOrder: (orderId: string) => void;
}) {
  const theme = useTheme();
  const styles = createStyles(theme);
  const grouped = useGroupedList();
  const earliest = demand[0];

  return (
    <Pressable style={grouped.row} onPress={onToggle} accessibilityState={{ expanded }}>
      <View style={styles.headerLine}>
        <View style={styles.body}>
          <Text style={styles.name}>{flowerName(flowerId)}</Text>
          <Text style={styles.context}>
            {demand.length > 1
              ? `${demand.length} orders, first due ${earliest ? formatDue(earliest.dueDate) : ''}`
              : earliest
                ? `${earliest.customerName}, due ${formatDue(earliest.dueDate)}`
                : ''}
          </Text>
        </View>
        <View style={styles.tag}>
          <Text style={[styles.tagNumber, { color: urgent ? theme.danger : theme.warning }]}>
            {deficit}
          </Text>
          <Text style={styles.tagUnit}>short</Text>
        </View>
      </View>

      {expanded ? (
        <View style={styles.expansion}>
          {demand.map((d) => (
            <Pressable key={d.orderId} style={styles.demandLine} onPress={() => onOpenOrder(d.orderId)}>
              <Text style={styles.demandName} numberOfLines={1}>
                {d.customerName}
              </Text>
              <Text style={styles.demandMeta}>
                {formatDue(d.dueDate)}, has {d.fulfilledQuantity} of {d.quantity}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : null}
    </Pressable>
  );
}

function createStyles(theme: ThemeTokens) {
  return StyleSheet.create({
    headerLine: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
    body: { flex: 1, minWidth: 0 },
    name: {
      fontFamily: typography.body,
      fontSize: fontSize.subtitle,
      fontWeight: '600',
      color: theme.textPrimary,
    },
    context: {
      fontFamily: typography.body,
      fontSize: fontSize.caption + 1,
      color: theme.textSecondary,
      marginTop: 1,
    },
    tag: { alignItems: 'flex-end', minWidth: 48 },
    tagNumber: { fontFamily: typography.body, fontSize: 26, lineHeight: 28, ...numeric },
    tagUnit: { fontFamily: typography.body, fontSize: fontSize.caption, color: theme.textSecondary },
    expansion: {
      marginTop: spacing.sm,
      backgroundColor: theme.flowerCard,
      borderRadius: radius.md,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.xs,
    },
    demandLine: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: spacing.sm,
      paddingVertical: spacing.sm,
    },
    demandName: {
      flex: 1,
      fontFamily: typography.body,
      fontSize: fontSize.body,
      fontWeight: '600',
      color: theme.primary,
    },
    demandMeta: { fontFamily: typography.body, fontSize: fontSize.caption + 1, color: theme.textSecondary },
  });
}
