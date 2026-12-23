// Home dashboard (flow redesign). The landing screen, built around the daily loop:
// check what needs buying → buy → stock it in. Greeting + global search + the two
// highest-frequency actions up top, then a "Needs buying" summary (shopping list),
// "Coming up" (soonest-due orders with fulfillment), and recent activity. Every card
// deep-links to the full screen it summarizes.

import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SearchBar } from '@/components/SearchBar';
import { SettingsButton } from '@/components/SettingsButton';
import { flowerName } from '@/data/flowers';
import { deriveShoppingList, fulfillmentRatio } from '@/lib/allocation';
import { receiptItemCount } from '@/lib/receipts';
import { globalSearch } from '@/lib/search';
import { useStore } from '@/lib/store';
import { cardElevation, fontSize, numeric, radius, spacing, typography, type ThemeTokens } from '@/lib/theme';
import { useTheme } from '@/lib/theme-context';

function formatDue(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
}

/** Days from today (local midnight) to an ISO due date; NaN-safe. */
function daysUntil(iso: string): number {
  const due = new Date(iso);
  if (Number.isNaN(due.getTime())) return Infinity;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  due.setHours(0, 0, 0, 0);
  return Math.round((due.getTime() - today.getTime()) / 86400000);
}

export default function HomeScreen() {
  const theme = useTheme();
  const styles = createStyles(theme);
  const insets = useSafeAreaInsets();
  const { orders, inventory, receipts, adjustments, hydrated } = useStore();
  const [query, setQuery] = useState('');

  const activeOrders = useMemo(
    () =>
      orders
        .filter((o) => o.status === 'active')
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate) || a.createdAt.localeCompare(b.createdAt)),
    [orders]
  );
  const shopping = useMemo(() => deriveShoppingList(orders, inventory), [orders, inventory]);
  const results = useMemo(() => globalSearch(query, orders, receipts), [query, orders, receipts]);

  const totalDeficit = shopping.reduce((s, e) => s + e.deficit, 0);
  const upcoming = activeOrders.slice(0, 3);
  const lastReceipt = receipts.length > 0 ? receipts[0] : null;
  const lastAdjustment = adjustments.length > 0 ? adjustments[0] : null;

  // The date is the headline: the whole screen answers "what does today need?".
  const today = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'short', // the long form wraps beside the gear on an iPhone
    day: 'numeric',
  });
  const summary = !hydrated
    ? ' '
    : [
        `${activeOrders.length} active order${activeOrders.length === 1 ? '' : 's'}`,
        totalDeficit > 0
          ? `${totalDeficit} stem${totalDeficit === 1 ? '' : 's'} to buy`
          : 'nothing to buy',
      ].join(', ');

  const searching = query.trim().length > 0;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + spacing.lg }]}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.header}>
        <Text style={styles.title}>{today}</Text>
        <SettingsButton />
      </View>
      <Text style={styles.summary}>{summary}</Text>

      <View style={styles.searchWrap}>
        <SearchBar
          value={query}
          onChangeText={setQuery}
          placeholder="Search orders, flowers, receipts"
        />
      </View>

      {searching ? (
        <View style={styles.group}>
          {results.length === 0 ? (
            <Text style={[styles.emptyText, styles.groupPad]}>No orders, flowers or receipts match “{query.trim()}”.</Text>
          ) : (
            results.map((r, i) => {
              const divider = i > 0 ? styles.divider : null;
              if (r.kind === 'order') {
                return (
                  <Pressable
                    key={`o-${r.order.id}`}
                    style={[styles.row, divider]}
                    onPress={() =>
                      router.push(
                        r.order.status === 'archived'
                          ? `/order/${r.order.id}?readonly=1`
                          : `/order/${r.order.id}`
                      )
                    }
                  >
                    <View style={styles.rowBody}>
                      <Text style={styles.rowName}>{r.order.customerName}</Text>
                      <Text style={styles.rowMeta}>
                        {r.order.status === 'archived' ? 'Archived order, ' : 'Order, '}due {formatDue(r.order.dueDate)}
                      </Text>
                    </View>
                  </Pressable>
                );
              }
              if (r.kind === 'flower') {
                return (
                  <Pressable
                    key={`f-${r.flowerId}`}
                    style={[styles.row, divider]}
                    onPress={() => router.push('/inventory')}
                  >
                    <View style={styles.rowBody}>
                      <Text style={styles.rowName}>{flowerName(r.flowerId)}</Text>
                      <Text style={styles.rowMeta}>Flower, open in Inventory</Text>
                    </View>
                  </Pressable>
                );
              }
              return (
                <Pressable
                  key={`r-${r.receipt.id}`}
                  style={[styles.row, divider]}
                  onPress={() => router.push('/inventory?segment=receipts')}
                >
                  <View style={styles.rowBody}>
                    <Text style={styles.rowName}>Receipt from {formatDue(r.receipt.submittedAt)}</Text>
                    <Text style={styles.rowMeta}>{receiptItemCount(r.receipt)}</Text>
                  </View>
                </Pressable>
              );
            })
          )}
        </View>
      ) : (
        <>
          <View style={styles.actions}>
            <Pressable
              style={[styles.action, styles.actionPrimary]}
              onPress={() => router.push('/order/new')}
            >
              <Text style={styles.actionPrimaryLabel}>New order</Text>
            </Pressable>
            <Pressable
              style={[styles.action, styles.actionSecondary]}
              onPress={() => router.push('/stock-in?action=camera')}
            >
              <Text style={styles.actionSecondaryLabel}>Add receipt</Text>
            </Pressable>
          </View>

          <View style={styles.sectionHead}>
            <Text style={styles.sectionTitle}>To buy</Text>
            <Pressable onPress={() => router.push('/shopping-list')} hitSlop={8}>
              <Text style={styles.sectionLink}>Shopping list</Text>
            </Pressable>
          </View>
          <View style={styles.group}>
            {!hydrated ? null : shopping.length === 0 ? (
              <Text style={[styles.emptyText, styles.groupPad]}>
                Every active order is covered by what you have.
              </Text>
            ) : (
              <>
                {shopping.slice(0, 3).map((e, i) => {
                  const urgent = daysUntil(e.earliestDueDate) <= 2;
                  return (
                    <Pressable
                      key={e.flowerId}
                      style={[styles.row, i > 0 && styles.divider]}
                      onPress={() => router.push('/shopping-list')}
                    >
                      <View style={styles.rowBody}>
                        <Text style={styles.rowName}>{flowerName(e.flowerId)}</Text>
                        <Text style={styles.rowMeta}>
                          {e.demand.length > 1
                            ? `${e.demand.length} orders, first due ${formatDue(e.earliestDueDate)}`
                            : `${e.demand[0]?.customerName ?? 'An order'}, due ${formatDue(e.earliestDueDate)}`}
                        </Text>
                      </View>
                      <View style={styles.tag}>
                        <Text style={[styles.tagNumber, { color: urgent ? theme.danger : theme.warning }]}>
                          {e.deficit}
                        </Text>
                        <Text style={styles.tagUnit}>short</Text>
                      </View>
                    </Pressable>
                  );
                })}
                {shopping.length > 3 ? (
                  <Pressable
                    style={[styles.row, styles.divider]}
                    onPress={() => router.push('/shopping-list')}
                  >
                    <Text style={styles.sectionLink}>
                      {shopping.length - 3} more flower{shopping.length - 3 === 1 ? '' : 's'} on the shopping list
                    </Text>
                  </Pressable>
                ) : null}
              </>
            )}
          </View>

          <View style={styles.sectionHead}>
            <Text style={styles.sectionTitle}>Coming up</Text>
            <Pressable onPress={() => router.push('/orders')} hitSlop={8}>
              <Text style={styles.sectionLink}>All orders</Text>
            </Pressable>
          </View>
          <View style={styles.group}>
            {!hydrated ? null : upcoming.length === 0 ? (
              <Text style={[styles.emptyText, styles.groupPad]}>
                No active orders. New ones show up here by due date.
              </Text>
            ) : (
              upcoming.map((o, i) => {
                const pct = Math.round(fulfillmentRatio(o) * 100);
                const ready = pct >= 100;
                const short = o.flowers.filter((f) => f.fulfilledQuantity < f.quantity).length;
                return (
                  <Pressable
                    key={o.id}
                    style={[styles.row, i > 0 && styles.divider]}
                    onPress={() => router.push(`/order/${o.id}`)}
                  >
                    <View style={styles.rowBody}>
                      <Text style={styles.rowName}>{o.customerName}</Text>
                      <Text style={styles.rowMeta}>
                        Due {formatDue(o.dueDate)}, {pct}% in hand
                      </Text>
                      <View style={styles.track}>
                        <View
                          style={[
                            styles.fill,
                            {
                              width: `${Math.min(100, pct)}%`,
                              backgroundColor: ready ? theme.primary : theme.warning,
                            },
                          ]}
                        />
                      </View>
                    </View>
                    <Text style={[styles.status, { color: ready ? theme.primary : theme.warning }]}>
                      {ready ? 'Ready' : `${short} flower${short === 1 ? '' : 's'} short`}
                    </Text>
                  </Pressable>
                );
              })
            )}
          </View>

          {lastReceipt || lastAdjustment ? (
            <>
              <View style={styles.sectionHead}>
                <Text style={styles.sectionTitle}>Recent changes</Text>
              </View>
              <View style={styles.group}>
                {lastReceipt ? (
                  <Pressable
                    style={styles.row}
                    onPress={() => router.push('/inventory?segment=receipts')}
                  >
                    <View style={styles.rowBody}>
                      <Text style={styles.rowName}>Receipt filed</Text>
                      <Text style={styles.rowMeta}>
                        {formatDue(lastReceipt.submittedAt)}, {receiptItemCount(lastReceipt)}
                      </Text>
                    </View>
                  </Pressable>
                ) : null}
                {lastAdjustment ? (
                  <View style={[styles.row, lastReceipt ? styles.divider : null]}>
                    <View style={styles.rowBody}>
                      <Text style={styles.rowName}>
                        {flowerName(lastAdjustment.flowerId)} {lastAdjustment.delta > 0 ? '+' : ''}
                        {lastAdjustment.delta}
                      </Text>
                      <Text style={styles.rowMeta}>
                        {formatDue(lastAdjustment.createdAt)}, {lastAdjustment.reason}
                      </Text>
                    </View>
                  </View>
                ) : null}
              </View>
            </>
          ) : null}
        </>
      )}
    </ScrollView>
  );
}

function createStyles(theme: ThemeTokens) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background },
    content: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xl * 2 },
    header: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
    title: {
      flex: 1,
      fontFamily: typography.display,
      fontSize: fontSize.header,
      fontWeight: '700',
      letterSpacing: -0.6,
      color: theme.textPrimary,
    },
    summary: {
      fontFamily: typography.body,
      fontSize: fontSize.body,
      color: theme.textSecondary,
      marginTop: 2,
      marginBottom: spacing.lg,
    },
    searchWrap: { marginBottom: spacing.xs },

    actions: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.sm },
    action: {
      flex: 1,
      borderRadius: radius.md,
      paddingVertical: spacing.md + 2,
      alignItems: 'center',
    },
    actionPrimary: { backgroundColor: theme.primary },
    actionSecondary: { backgroundColor: theme.surface, ...cardElevation(theme) },
    actionPrimaryLabel: {
      fontFamily: typography.body,
      fontSize: fontSize.body,
      fontWeight: '600',
      color: theme.surface,
    },
    actionSecondaryLabel: {
      fontFamily: typography.body,
      fontSize: fontSize.body,
      fontWeight: '600',
      color: theme.textPrimary,
    },

    sectionHead: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'baseline',
      marginTop: spacing.xl,
      marginBottom: spacing.sm,
    },
    sectionTitle: {
      fontFamily: typography.body,
      fontSize: fontSize.subtitle,
      fontWeight: '700',
      color: theme.textPrimary,
    },
    sectionLink: { fontFamily: typography.body, fontSize: fontSize.body, color: theme.primary },

    group: {
      backgroundColor: theme.surface,
      borderRadius: radius.lg,
      paddingHorizontal: spacing.lg,
      ...cardElevation(theme),
    },
    groupPad: { paddingVertical: spacing.lg },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      paddingVertical: spacing.md,
    },
    divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.border },
    rowBody: { flex: 1, minWidth: 0 },
    rowName: { fontFamily: typography.body, fontSize: fontSize.body, fontWeight: '600', color: theme.textPrimary },
    rowMeta: {
      fontFamily: typography.body,
      fontSize: fontSize.caption + 1,
      color: theme.textSecondary,
      marginTop: 1,
    },

    // Bucket tag: the stem count is the loudest element on the screen.
    tag: { alignItems: 'flex-end', minWidth: 48 },
    tagNumber: { fontFamily: typography.body, fontSize: 26, lineHeight: 28, ...numeric },
    tagUnit: { fontFamily: typography.body, fontSize: fontSize.caption, color: theme.textSecondary },

    status: { fontFamily: typography.body, fontSize: fontSize.caption + 1, fontWeight: '600' },
    track: {
      height: 4,
      borderRadius: 2,
      backgroundColor: theme.progressTrack,
      overflow: 'hidden',
      marginTop: spacing.sm,
    },
    fill: { height: '100%', borderRadius: 2 },

    emptyText: { fontFamily: typography.body, fontSize: fontSize.body, color: theme.textSecondary },
  });
}
