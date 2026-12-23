// Order summary card (SPEC §5.2). Shows customer, due date, delivery, payment and
// a fulfillment progress bar; at 100% the status reads "Ready" in the primary color (a derived UI state only — Order.status stays 'active'). Optional swipe
// actions: left → Mark Delivered (US5/T044), right → Cancel Order (US1/T022). The
// `muted` variant is the Archive palette (SPEC §5.6).

import { useRef } from 'react';
import { Swipeable } from 'react-native-gesture-handler';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { fulfillmentRatio } from '@/lib/allocation';
import { cardElevation, fontSize, numeric, radius, spacing, typography, type ThemeTokens } from '@/lib/theme';
import { useTheme } from '@/lib/theme-context';
import type { Order } from '@/types';

const PAYMENT_LABEL: Record<Order['paymentStatus'], string> = {
  unpaid: 'Not paid',
  partial: 'Deposit paid',
  paid: 'Paid in full',
};

function formatDue(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

type Props = {
  order: Order;
  onPress: () => void;
  onCancel?: () => void;
  onMarkDelivered?: () => void;
  muted?: boolean;
};

export function OrderCard({ order, onPress, onCancel, onMarkDelivered, muted }: Props) {
  const theme = useTheme();
  const styles = createStyles(theme);
  const swipeableRef = useRef<Swipeable>(null);
  const ratio = fulfillmentRatio(order);
  const pct = Math.round(ratio * 100);
  const fullySupplied = ratio >= 1 && order.flowers.length > 0;

  const statusColor = muted ? theme.textSecondary : fullySupplied ? theme.primary : theme.warning;

  const card = (
    <Pressable onPress={onPress} style={[styles.card, muted && styles.cardMuted]}>
      <View style={styles.headLine}>
        <Text style={[styles.name, muted && styles.textMuted]} numberOfLines={1}>
          {order.customerName}
        </Text>
        <Text style={[styles.status, { color: statusColor }]}>
          {fullySupplied ? 'Ready' : `${pct}%`}
        </Text>
      </View>
      <Text style={styles.meta}>
        Due {formatDue(order.dueDate)}, {order.deliveryType === 'delivery' ? 'delivery' : 'pickup'}
      </Text>
      <Text style={styles.meta}>
        {PAYMENT_LABEL[order.paymentStatus]}
        {order.totalPrice != null ? `, $${order.totalPrice.toFixed(2)} total` : ''}
      </Text>

      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${pct}%`, backgroundColor: statusColor }]} />
      </View>
    </Pressable>
  );

  // No swipe handlers (e.g. Archive) → render the card directly.
  if (!onCancel && !onMarkDelivered) return card;

  return (
    <Swipeable
      ref={swipeableRef}
      renderLeftActions={
        onMarkDelivered
          ? () => (
              <View style={[styles.action, styles.deliverAction]}>
                <Text style={styles.actionText}>Mark{'\n'}delivered</Text>
              </View>
            )
          : undefined
      }
      onSwipeableLeftOpen={() => {
        swipeableRef.current?.close();
        onMarkDelivered?.();
      }}
      renderRightActions={
        onCancel
          ? () => (
              <View style={[styles.action, styles.cancelAction]}>
                <Text style={styles.actionText}>Cancel</Text>
              </View>
            )
          : undefined
      }
      onSwipeableRightOpen={() => {
        swipeableRef.current?.close();
        onCancel?.();
      }}
    >
      {card}
    </Swipeable>
  );
}

function createStyles(theme: ThemeTokens) {
  return StyleSheet.create({
    card: {
      backgroundColor: theme.surface,
      borderRadius: radius.lg,
      paddingVertical: spacing.md,
      paddingHorizontal: spacing.lg,
      marginBottom: spacing.sm,
      ...cardElevation(theme),
    },
    cardMuted: { backgroundColor: theme.flowerCard },
    headLine: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'baseline',
      gap: spacing.md,
      marginBottom: 2,
    },
    name: {
      flex: 1,
      fontFamily: typography.body,
      fontSize: fontSize.subtitle,
      fontWeight: '600',
      color: theme.textPrimary,
    },
    status: { fontFamily: typography.body, fontSize: fontSize.body, ...numeric },
    meta: {
      fontFamily: typography.body,
      fontSize: fontSize.caption + 1,
      color: theme.textSecondary,
      marginTop: 1,
    },
    textMuted: { color: theme.textSecondary },
    progressTrack: {
      height: 4,
      borderRadius: 2,
      backgroundColor: theme.progressTrack,
      overflow: 'hidden',
      marginTop: spacing.sm,
    },
    progressFill: { height: '100%', borderRadius: 2 },
    action: {
      justifyContent: 'center',
      alignItems: 'center',
      width: 96,
      marginBottom: spacing.sm,
      borderRadius: radius.lg,
    },
    deliverAction: { backgroundColor: theme.primary },
    cancelAction: { backgroundColor: theme.danger },
    actionText: {
      color: theme.surface,
      fontFamily: typography.body,
      fontWeight: '600',
      textAlign: 'center',
    },
  });
}
