// Inventory row (SPEC §5.5). The free stem count is the row's tag; on hand and
// spoken-for sit underneath with a usage bar, last price + unit + date, a quiet
// "all spoken for" note when live demand has used every stem, and an Adjust link
// that opens the manual-adjust sheet. Flow redesign: tapping the row expands it
// to show which active orders its allocated stems are committed to.

import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useGroupedList } from '@/components/GroupedList';
import { flowerName } from '@/data/flowers';
import type { InventoryRowData } from '@/hooks/useInventory';
import type { DemandLine } from '@/lib/allocation';
import { fontSize, numeric, radius, spacing, typography, type ThemeTokens } from '@/lib/theme';
import { useTheme } from '@/lib/theme-context';

function formatDate(iso?: string): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function InventoryRow({
  item,
  onAdjust,
  expanded,
  onToggle,
  allocations,
  onOpenOrder,
}: {
  item: InventoryRowData;
  onAdjust: () => void;
  expanded: boolean;
  onToggle: () => void;
  /** Active orders this flower's stems are committed to, soonest-due first. */
  allocations: DemandLine[];
  onOpenOrder: (orderId: string) => void;
}) {
  const theme = useTheme();
  const styles = createStyles(theme);
  const grouped = useGroupedList();
  const fullyAllocated = item.availableStock === 0 && item.hasUnmetDemand;
  const usedPct =
    item.totalStock > 0 ? Math.round((item.allocatedStock / item.totalStock) * 100) : 0;
  const date = formatDate(item.lastReceiptDate);

  return (
    <Pressable style={grouped.row} onPress={onToggle} accessibilityState={{ expanded }}>
      <View style={styles.headerLine}>
        <View style={styles.body}>
          <Text style={styles.name}>{flowerName(item.flowerId)}</Text>
          <Text style={styles.stats}>
            {item.totalStock} on hand, {item.allocatedStock} for orders
          </Text>
        </View>
        <View style={styles.tag}>
          <Text style={[styles.tagNumber, item.availableStock === 0 && styles.tagNumberZero]}>
            {item.availableStock}
          </Text>
          <Text style={styles.tagUnit}>free</Text>
        </View>
      </View>

      <View style={styles.track}>
        <View style={[styles.fill, { width: `${usedPct}%` }, fullyAllocated && styles.fillWarn]} />
      </View>

      <View style={styles.footLine}>
        <Text style={styles.price}>
          {fullyAllocated
            ? item.totalStock === 0
              ? 'None in stock'
              : 'All spoken for'
            : item.lastPrice != null
              ? `$${item.lastPrice.toFixed(2)} per ${item.lastPriceUnit ?? 'stem'}${date ? `, ${date}` : ''}`
              : 'No price yet'}
        </Text>
        <Pressable onPress={onAdjust} hitSlop={10}>
          <Text style={styles.adjust}>Adjust</Text>
        </Pressable>
      </View>

      {expanded ? (
        <View style={styles.expansion}>
          {allocations.length === 0 ? (
            <Text style={styles.allocMeta}>No active orders need this flower.</Text>
          ) : (
            allocations.map((a) => (
              <Pressable
                key={a.orderId}
                style={styles.allocLine}
                onPress={() => onOpenOrder(a.orderId)}
              >
                <Text style={styles.allocName} numberOfLines={1}>
                  {a.customerName}
                </Text>
                <Text style={styles.allocMeta}>
                  {a.fulfilledQuantity} of {a.quantity} set aside
                </Text>
              </Pressable>
            ))
          )}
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
    stats: {
      fontFamily: typography.body,
      fontSize: fontSize.caption + 1,
      color: theme.textSecondary,
      marginTop: 1,
    },
    tag: { alignItems: 'flex-end', minWidth: 48 },
    tagNumber: { fontFamily: typography.body, fontSize: 26, lineHeight: 28, color: theme.textPrimary, ...numeric },
    tagNumberZero: { color: theme.textSecondary },
    tagUnit: { fontFamily: typography.body, fontSize: fontSize.caption, color: theme.textSecondary },
    track: {
      height: 4,
      borderRadius: 2,
      backgroundColor: theme.progressTrack,
      overflow: 'hidden',
      marginTop: spacing.sm,
    },
    fill: { height: '100%', borderRadius: 2, backgroundColor: theme.primary },
    fillWarn: { backgroundColor: theme.warning },
    footLine: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginTop: spacing.sm,
    },
    price: { fontFamily: typography.body, fontSize: fontSize.caption + 1, color: theme.textSecondary },
    adjust: { fontFamily: typography.body, fontSize: fontSize.body, fontWeight: '600', color: theme.primary },
    expansion: {
      marginTop: spacing.sm,
      backgroundColor: theme.flowerCard,
      borderRadius: radius.md,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.xs,
    },
    allocLine: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: spacing.sm,
      paddingVertical: spacing.sm,
    },
    allocName: {
      flex: 1,
      fontFamily: typography.body,
      fontSize: fontSize.body,
      fontWeight: '600',
      color: theme.primary,
    },
    allocMeta: { fontFamily: typography.body, fontSize: fontSize.caption + 1, color: theme.textSecondary },
  });
}
