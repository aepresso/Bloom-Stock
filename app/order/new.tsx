// New Order wizard (SPEC §5.3). Two steps that slide forward (no popups): Step 1
// Customer Info, Step 2 Add Flowers via the shared FlowerPickerGrid. A persistent
// "Save Order" footer is visible on both steps and enabled as soon as the minimum
// required fields are met, so she can save without stepping through in order. Same
// single-step-at-a-time layout on iPad (no split view). Draft autosave is wired in
// US7 (T049/T050).

import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Animated,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DueDateField, PhotoPicker, PriceField, Segmented, TextField } from '@/components/forms';
import { FlowerPickerGrid } from '@/components/FlowerPickerGrid';
import { useOrders } from '@/hooks/useOrders';
import { useRecencyOrder } from '@/hooks/useRecencyOrder';
import { confirmAction } from '@/lib/confirm';
import { deleteImage } from '@/lib/images';
import { parsePrice } from '@/lib/price';
import { draftOrderStore } from '@/lib/storage';
import { fontSize, radius, spacing, typography, type ThemeTokens } from '@/lib/theme';
import { useTheme } from '@/lib/theme-context';
import type { DeliveryType, DraftOrder, OrderFlower, PaymentStatus } from '@/types';

function todayIso(): string {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  return d.toISOString();
}

/** Builds a natural-language list of what's missing, e.g. "Needs a name and a flower". */
function describeMissingFields(
  customerName: string,
  dueDateValid: boolean,
  hasFlower: boolean
): string {
  const missing: string[] = [];
  if (customerName.trim().length === 0) missing.push('a name');
  if (!dueDateValid) missing.push('a due date');
  if (!hasFlower) missing.push('a flower');

  if (missing.length === 0) return '';
  if (missing.length === 1) return `Needs ${missing[0]}`;
  if (missing.length === 2) return `Needs ${missing[0]} and ${missing[1]}`;
  return `Needs ${missing[0]}, ${missing[1]}, and ${missing[2]}`;
}

export default function NewOrderScreen() {
  const theme = useTheme();
  const styles = createStyles(theme);
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { createOrder } = useOrders();
  const recencyOrder = useRecencyOrder();

  const [step, setStep] = useState<0 | 1>(0);
  // Lazy init keeps a single stable Animated.Value without touching a ref in render.
  const [translateX] = useState(() => new Animated.Value(0));

  const [customerName, setCustomerName] = useState('');
  const [instagramHandle, setInstagramHandle] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [dueDate, setDueDate] = useState(todayIso());
  const [deliveryType, setDeliveryType] = useState<DeliveryType>('delivery');
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('unpaid');
  const [totalPrice, setTotalPrice] = useState('');
  const [notes, setNotes] = useState('');
  const [referencePhotoUri, setReferencePhotoUri] = useState<string | undefined>();
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [showValidationError, setShowValidationError] = useState(false);
  const [shake] = useState(() => new Animated.Value(0));

  // Draft autosave (SPEC §5.3). Gate persistence until the resume prompt resolves so
  // we never overwrite an existing draft before the user decides to keep it.
  const [draftChecked, setDraftChecked] = useState(false);

  const applyDraft = (draft: DraftOrder) => {
    setCustomerName(draft.customerName ?? '');
    setInstagramHandle(draft.instagramHandle ?? '');
    setPhoneNumber(draft.phoneNumber ?? '');
    if (draft.dueDate) setDueDate(draft.dueDate);
    if (draft.deliveryType) setDeliveryType(draft.deliveryType);
    if (draft.paymentStatus) setPaymentStatus(draft.paymentStatus);
    setTotalPrice(draft.totalPrice != null ? String(draft.totalPrice) : '');
    setNotes(draft.notes ?? '');
    setReferencePhotoUri(draft.referencePhotoUri);
    setQuantities(Object.fromEntries((draft.flowers ?? []).map((f) => [f.flowerId, f.quantity])));
  };

  // On mount: offer to resume an in-progress draft if one has meaningful content.
  useEffect(() => {
    let active = true;
    (async () => {
      const draft = await draftOrderStore.get();
      if (!active) return;
      const hasContent = !!draft && (!!draft.customerName || (draft.flowers?.length ?? 0) > 0);
      if (draft && hasContent) {
        // Until this is answered, nothing is autosaved, so it must work on web too
        // (Alert.alert is a no-op there and the draft was never resumed or saved).
        confirmAction({
          title: 'Resume draft?',
          message: 'You have an unsaved order in progress.',
          cancelLabel: 'Discard',
          confirmLabel: 'Resume',
          onConfirm: () => {
            applyDraft(draft);
            setDraftChecked(true);
          },
          onCancel: () => {
            void deleteImage(draft.referencePhotoUri);
            void draftOrderStore.clear();
            setDraftChecked(true);
          },
        });
      } else {
        setDraftChecked(true);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Persist the draft on every change once the resume decision is made.
  useEffect(() => {
    if (!draftChecked) return;
    const draftPrice = parsePrice(totalPrice);
    const draft: DraftOrder = {
      customerName,
      instagramHandle,
      phoneNumber,
      dueDate,
      deliveryType,
      paymentStatus,
      totalPrice: draftPrice.ok ? draftPrice.value : undefined,
      notes,
      referencePhotoUri,
      flowers: Object.entries(quantities)
        .filter(([, q]) => q > 0)
        .map(([flowerId, quantity]) => ({ flowerId, quantity, fulfilledQuantity: 0 })),
      lastSavedAt: new Date().toISOString(),
    };
    void draftOrderStore.set(draft);
  }, [
    draftChecked,
    customerName,
    instagramHandle,
    phoneNumber,
    dueDate,
    deliveryType,
    paymentStatus,
    totalPrice,
    notes,
    referencePhotoUri,
    quantities,
  ]);

  const goTo = (next: 0 | 1) => {
    setStep(next);
    Animated.timing(translateX, {
      toValue: next === 0 ? 0 : -width,
      duration: 280,
      useNativeDriver: true,
    }).start();
  };

  const flowers: OrderFlower[] = Object.entries(quantities)
    .filter(([, q]) => q > 0)
    .map(([flowerId, quantity]) => ({ flowerId, quantity, fulfilledQuantity: 0 }));

  const price = parsePrice(totalPrice);
  const dueDateValid =
    !!dueDate && new Date(dueDate).getTime() >= new Date(todayIso()).setHours(0, 0, 0, 0);
  const isValid =
    customerName.trim().length > 0 && dueDateValid && flowers.length >= 1 && price.ok;

  const validationMessage = price.ok
    ? describeMissingFields(customerName, dueDateValid, flowers.length >= 1)
    : 'Enter the total price as a number, like 45 or 45.50';

  const runShake = () => {
    Animated.sequence([
      Animated.timing(shake, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(shake, { toValue: -10, duration: 50, useNativeDriver: true }),
      Animated.timing(shake, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(shake, { toValue: 0, duration: 50, useNativeDriver: true }),
    ]).start();
  };

  const onSave = () => {
    if (!isValid) {
      setShowValidationError(true);
      runShake();
      return;
    }
    createOrder({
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
    void draftOrderStore.clear(); // draft promoted to a saved order
    router.back();
  };

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.stepsHeader}>
        <Pressable onPress={() => goTo(0)} hitSlop={8}>
          <Text style={[styles.stepTab, step === 0 && styles.stepTabActive]}>1. Customer</Text>
        </Pressable>
        <Pressable onPress={() => goTo(1)} hitSlop={8}>
          <Text style={[styles.stepTab, step === 1 && styles.stepTabActive]}>2. Flowers</Text>
        </Pressable>
      </View>

      <Animated.View style={[styles.panels, { width: width * 2, transform: [{ translateX }] }]}>
        {/* Step 1 — Customer Info */}
        <View style={[styles.panel, { width }]}>
          <ScrollView
            contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps="handled"
          >
            <TextField
              label="Customer name"
              value={customerName}
              onChangeText={setCustomerName}
              placeholder="Jane Doe"
            />
            <TextField
              label="Instagram handle"
              value={instagramHandle}
              onChangeText={setInstagramHandle}
              placeholder="@handle"
              autoCapitalize="none"
            />
            <TextField
              label="Phone number"
              value={phoneNumber}
              onChangeText={setPhoneNumber}
              placeholder="5551234567"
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
            <TextField
              label="Notes"
              value={notes}
              onChangeText={setNotes}
              placeholder="Colors, card message, allergies"
              multiline
            />
            <PhotoPicker uri={referencePhotoUri} onChange={setReferencePhotoUri} />
            <Pressable style={styles.nextBtn} onPress={() => goTo(1)}>
              <Text style={styles.nextBtnText}>Next: choose flowers</Text>
            </Pressable>
          </ScrollView>
        </View>

        {/* Step 2 — Add Flowers */}
        <View style={[styles.panel, { width, paddingHorizontal: spacing.lg }]}>
          <FlowerPickerGrid
            quantities={quantities}
            onSetQuantity={setQuantity(setQuantities)}
            recencyOrder={recencyOrder}
          />
        </View>
      </Animated.View>

      {/* Persistent Save footer (both steps) */}
      <View style={[styles.footer, { paddingBottom: insets.bottom || spacing.md }]}>
        {showValidationError && !isValid ? (
          <Text style={styles.validationError}>{validationMessage}</Text>
        ) : null}
        <Animated.View style={{ transform: [{ translateX: shake }] }}>
          <Pressable
            style={[styles.saveBtn, !isValid && styles.saveBtnDisabled]}
            onPress={onSave}
          >
            <Text style={[styles.saveBtnText, !isValid && styles.saveBtnTextDisabled]}>Save order</Text>
          </Pressable>
        </Animated.View>
      </View>
    </KeyboardAvoidingView>
  );
}

/** Curried setter: update one flower's quantity in the map, dropping zeros. */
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
    stepsHeader: {
      flexDirection: 'row',
      gap: spacing.xl,
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.md,
    },
    stepTab: { fontFamily: typography.body, fontSize: fontSize.body, color: theme.textSecondary },
    stepTabActive: { color: theme.textPrimary, fontWeight: '700' },
    panels: { flex: 1, flexDirection: 'row' },
    panel: { flex: 1 },
    scroll: { padding: spacing.lg, paddingBottom: spacing.xl },
    nextBtn: {
      backgroundColor: theme.surface,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: radius.md,
      paddingVertical: spacing.md,
      alignItems: 'center',
      marginTop: spacing.sm,
    },
    nextBtnText: { fontFamily: typography.body, fontSize: fontSize.body, fontWeight: '600', color: theme.textPrimary },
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
      paddingVertical: spacing.md + 2,
      alignItems: 'center',
    },
    saveBtnDisabled: { backgroundColor: theme.progressTrack },
    saveBtnTextDisabled: { color: theme.textSecondary },
    saveBtnText: { color: theme.surface, fontFamily: typography.body, fontSize: fontSize.body, fontWeight: '600' },
    validationError: {
      fontFamily: typography.body,
      fontSize: fontSize.caption,
      color: theme.danger,
      textAlign: 'center',
      marginBottom: spacing.sm,
    },
  });
}
