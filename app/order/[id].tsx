// Order Detail (SPEC §5.3 edit). One combined screen — all fields plus the inline
// FlowerPickerGrid for add/adjust/remove. Saving validates required fields, writes
// the order (store re-runs allocation), and returns. Reached from Orders (editable)
// or Archive (read-only via ?readonly=1, SPEC §5.6, no edit controls). Archived
// orders are read-only no matter how they were opened.

import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DueDateField, PhotoPicker, PriceField, Segmented, TextField } from '@/components/forms';
import { FlowerPickerGrid } from '@/components/FlowerPickerGrid';
import { OrderCard } from '@/components/OrderCard';
import { flowerName } from '@/data/flowers';
import { useOrders } from '@/hooks/useOrders';
import { useRecencyOrder } from '@/hooks/useRecencyOrder';
import { confirmAction, showNotice } from '@/lib/confirm';
import { deleteImage } from '@/lib/images';
import { parsePrice } from '@/lib/price';
import { fontSize, radius, spacing, typography, type ThemeTokens } from '@/lib/theme';
import { useTheme } from '@/lib/theme-context';
import type { DeliveryType, Order, OrderFlower, PaymentStatus } from '@/types';

export default function OrderDetailScreen() {
  const styles = createStyles(useTheme());
  const { id, readonly } = useLocalSearchParams<{ id: string; readonly?: string }>();
  const { getOrder, hydrated } = useOrders();
  const order = getOrder(id);

  // Wait for storage to load before deciding anything. The edit form seeds its state
  // from the order once, on mount, so mounting it before hydration (a cold load of
  // /order/:id, e.g. a refreshed PWA) left every field blank.
  if (!hydrated) return <View style={styles.center} />;

  if (!order) {
    return (
      <View style={styles.center}>
        <Text style={styles.empty}>This order no longer exists.</Text>
      </View>
    );
  }

  // Archived orders are always read-only, however they were reached: Home search
  // links don't carry ?readonly=1, and editing an archived order would let "Mark
  // delivered" consume its stems a second time.
  if (readonly === '1' || order.status === 'archived') return <ReadOnlyOrder order={order} />;

  return <OrderEditor key={order.id} order={order} />;
}

/** Read-only Archive view: the OrderCard summary plus the flower list. */
function ReadOnlyOrder({ order }: { order: Order }) {
  const styles = createStyles(useTheme());
  return (
    <ScrollView contentContainerStyle={styles.scroll}>
      <OrderCard order={order} onPress={() => {}} muted />
      {order.referencePhotoUri ? (
        <Image source={{ uri: order.referencePhotoUri }} style={styles.photo} contentFit="cover" />
      ) : null}
      <Text style={styles.sectionTitle}>Flowers</Text>
      {order.flowers.map((f) => (
        <Text key={f.flowerId} style={styles.flowerLine}>
          {flowerName(f.flowerId)}: {f.fulfilledQuantity} of {f.quantity}
        </Text>
      ))}
      {order.notes ? (
        <>
          <Text style={styles.sectionTitle}>Notes</Text>
          <Text style={styles.flowerLine}>{order.notes}</Text>
        </>
      ) : null}
    </ScrollView>
  );
}

function OrderEditor({ order }: { order: Order }) {
  const theme = useTheme();
  const styles = createStyles(theme);
  const insets = useSafeAreaInsets();
  const { updateOrder, deleteOrder, archiveOrder } = useOrders();
  const recencyOrder = useRecencyOrder();

  const [customerName, setCustomerName] = useState(order.customerName);
  const [instagramHandle, setInstagramHandle] = useState(order.instagramHandle ?? '');
  const [phoneNumber, setPhoneNumber] = useState(order.phoneNumber ?? '');
  const [dueDate, setDueDate] = useState(order.dueDate);
  const [deliveryType, setDeliveryType] = useState<DeliveryType>(order.deliveryType);
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>(order.paymentStatus);
  const [totalPrice, setTotalPrice] = useState(
    order.totalPrice != null ? String(order.totalPrice) : ''
  );
  const [notes, setNotes] = useState(order.notes ?? '');
  const [referencePhotoUri, setReferencePhotoUri] = useState(order.referencePhotoUri);
  const [quantities, setQuantities] = useState<Record<string, number>>(() =>
    Object.fromEntries(order.flowers.map((f) => [f.flowerId, f.quantity]))
  );

  const flowers: OrderFlower[] = useMemo(
    () =>
      Object.entries(quantities)
        .filter(([, q]) => q > 0)
        .map(([flowerId, quantity]) => ({ flowerId, quantity, fulfilledQuantity: 0 })),
    [quantities]
  );

  const price = parsePrice(totalPrice);
  const isValid =
    customerName.trim().length > 0 && !!dueDate && flowers.length >= 1 && price.ok;

  const invalidMessage = !price.ok
    ? 'Enter the total price as a number, like 45 or 45.50.'
    : 'Add a customer name, due date, and at least one flower.';

  /** Write the form to the store. Only call when isValid. */
  const commitEdits = () => {
    // If the photo was replaced or removed, the old file is now orphaned: clean it up.
    if (order.referencePhotoUri && order.referencePhotoUri !== referencePhotoUri) {
      void deleteImage(order.referencePhotoUri);
    }
    updateOrder(order.id, {
      customerName: customerName.trim(),
      instagramHandle: instagramHandle.trim().replace(/^@/, '') || undefined,
      phoneNumber: phoneNumber.replace(/\D/g, '') || undefined,
      dueDate,
      deliveryType,
      paymentStatus,
      totalPrice: price.ok ? price.value : undefined,
      notes: notes.trim() || undefined,
      referencePhotoUri,
      flowers,
    });
  };

  const onSave = () => {
    if (!isValid) {
      showNotice('Missing info', invalidMessage);
      return;
    }
    commitEdits();
    router.back();
  };

  const onCancelOrder = () =>
    confirmAction({
      title: 'Cancel order',
      message: `Permanently delete ${order.customerName}'s order?`,
      cancelLabel: 'Keep',
      confirmLabel: 'Cancel order',
      destructive: true,
      onConfirm: () => {
        deleteOrder(order.id);
        void deleteImage(order.referencePhotoUri);
        // Also clean up a picked-but-never-saved replacement photo, if any.
        if (referencePhotoUri && referencePhotoUri !== order.referencePhotoUri) {
          void deleteImage(referencePhotoUri);
        }
        router.back();
      },
    });

  // Marking delivered saves the form first, so edits made on this screen (payment,
  // price, notes) land on the archived order instead of being dropped. Both store
  // updates are functional, so the archive step sees the just-saved order.
  const onCloseOrder = () => {
    if (!isValid) {
      showNotice('Missing info', invalidMessage);
      return;
    }
    const deliver = () => {
      commitEdits();
      archiveOrder(order.id);
      router.back();
    };
    const pct = Math.round(
      (order.flowers.reduce((s, f) => s + f.fulfilledQuantity, 0) /
        Math.max(1, order.flowers.reduce((s, f) => s + f.quantity, 0))) *
        100
    );
    if (pct < 100) {
      confirmAction({
        title: 'Mark delivered',
        message: `Only ${pct}% of this order's stems are in hand. Mark it delivered anyway?`,
        cancelLabel: 'Not yet',
        confirmLabel: 'Mark delivered',
        onConfirm: deliver,
      });
    } else {
      deliver();
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <TextField label="Customer name" value={customerName} onChangeText={setCustomerName} />
        <TextField
          label="Instagram handle"
          value={instagramHandle}
          onChangeText={setInstagramHandle}
          autoCapitalize="none"
        />
        <TextField
          label="Phone number"
          value={phoneNumber}
          onChangeText={setPhoneNumber}
          keyboardType="phone-pad"
        />
        <DueDateField value={dueDate} onChange={setDueDate} />
        <Segmented
          label="Fulfillment"
          value={deliveryType}
          onChange={setDeliveryType}
          options={[
            { value: 'delivery', label: 'Delivery' },
            { value: 'pickup', label: 'Pickup' },
          ]}
        />
        <Segmented
          label="Payment"
          value={paymentStatus}
          onChange={setPaymentStatus}
          options={[
            { value: 'unpaid', label: 'Not paid' },
            { value: 'partial', label: 'Deposit' },
            { value: 'paid', label: 'Paid in full' },
          ]}
        />
        <PriceField value={totalPrice} onChange={setTotalPrice} />
        <TextField label="Notes" value={notes} onChangeText={setNotes} multiline />
        <PhotoPicker uri={referencePhotoUri} onChange={setReferencePhotoUri} />

        <Text style={styles.sectionTitle}>Flowers</Text>
        <View style={styles.pickerWrap}>
          <FlowerPickerGrid
            quantities={quantities}
            onSetQuantity={setQuantity(setQuantities)}
            recencyOrder={recencyOrder}
          />
        </View>

        <View style={styles.actionsRow}>
          <Pressable style={[styles.cancelBtn, styles.actionBtn]} onPress={onCancelOrder}>
            <Text style={styles.cancelBtnText}>Cancel order</Text>
          </Pressable>
          <Pressable style={[styles.closeBtn, styles.actionBtn]} onPress={onCloseOrder}>
            <Text style={styles.closeBtnText}>Mark delivered</Text>
          </Pressable>
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom || spacing.md }]}>
        <Pressable
          style={[styles.saveBtn, !isValid && styles.saveBtnDisabled]}
          onPress={onSave}
        >
          <Text style={[styles.saveBtnText, !isValid && styles.saveBtnTextDisabled]}>Save changes</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

function setQuantity(set: React.Dispatch<React.SetStateAction<Record<string, number>>>) {
  return (flowerId: string, quantity: number) =>
    set((prev) => {
      const next = { ...prev };
      if (quantity > 0) next[flowerId] = quantity;
      else delete next[flowerId];
      return next;
    });
}

function createStyles(theme: ThemeTokens) {
  return StyleSheet.create({
    root: { flex: 1, backgroundColor: theme.background },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    scroll: { padding: spacing.lg, paddingBottom: spacing.xl },
    sectionTitle: {
      fontFamily: typography.display,
      fontSize: fontSize.subtitle,
      fontWeight: '700',
      color: theme.textPrimary,
      marginTop: spacing.lg,
      marginBottom: spacing.sm,
    },
    // The inline grid is a FlatList; give it a bounded height inside the ScrollView.
    pickerWrap: { height: 360 },
    flowerLine: {
      fontFamily: typography.body,
      fontSize: fontSize.body,
      color: theme.textPrimary,
      marginBottom: spacing.xs,
    },
    photo: { width: '100%', height: 180, borderRadius: radius.lg, marginVertical: spacing.md },
    empty: { fontFamily: typography.body, fontSize: fontSize.body, color: theme.textSecondary },
    actionsRow: {
      flexDirection: 'row',
      gap: spacing.sm,
      marginTop: spacing.xl,
    },
    actionBtn: { flex: 1 },
    cancelBtn: {
      paddingVertical: spacing.md,
      alignItems: 'center',
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: theme.border,
      backgroundColor: theme.surface,
    },
    cancelBtnText: { fontFamily: typography.body, fontSize: fontSize.body, color: theme.danger },
    closeBtn: {
      paddingVertical: spacing.md,
      alignItems: 'center',
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: theme.border,
      backgroundColor: theme.surface,
    },
    closeBtnText: { fontFamily: typography.body, fontSize: fontSize.body, fontWeight: '600', color: theme.primary },
    footer: {
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.md,
      backgroundColor: theme.surface,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.border,
    },
    saveBtn: {
      backgroundColor: theme.primary,
      borderRadius: radius.md,
      paddingVertical: spacing.md,
      alignItems: 'center',
    },
    saveBtnDisabled: { backgroundColor: theme.progressTrack },
    saveBtnTextDisabled: { color: theme.textSecondary },
    saveBtnText: {
      color: theme.surface,
      fontFamily: typography.body,
      fontSize: fontSize.body,
      fontWeight: '600',
    },
  });
}
