// Stock-in flow (flow redesign). Stocking is an action, not a tab. She can attach a
// photo of the receipt, add the flowers she bought by hand, or both. Flowers go into
// inventory; the photo is only a record. Saved receipts live on the Inventory tab
// (Receipts segment).
//
// Params:
//   action  — 'camera' | 'upload' | 'manual': auto-launch that path on arrival
//             (+ menu, Home quick actions, shopping-run handoff)
//   prefill — JSON Record<flowerId, quantity>: seeds the flowers (shopping run)

import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FlowerPickerGrid } from '@/components/FlowerPickerGrid';
import { PriceField, Segmented } from '@/components/forms';
import { flowerName } from '@/data/flowers';
import { useInventory } from '@/hooks/useInventory';
import { useRecencyOrder } from '@/hooks/useRecencyOrder';
import { showNotice } from '@/lib/confirm';
import { deleteImage, persistImage } from '@/lib/images';
import { formatLastPrice, formatUnitPrice, parsePrice } from '@/lib/price';
import { buildReceiptLines, type PriceEntry } from '@/lib/receipts';
import { fontSize, radius, spacing, typography, type ThemeTokens } from '@/lib/theme';
import { useTheme } from '@/lib/theme-context';
import type { PriceUnit } from '@/types';

/** What is being entered. imageUri is '' when there is no photo. */
type Entry = { imageUri: string };

const UNITS: { value: PriceUnit; label: string }[] = [
  { value: 'stem', label: 'Stem' },
  { value: 'bunch', label: 'Bunch' },
];

function parsePrefill(raw: string | undefined): Record<string, number> {
  if (!raw) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return {};
    const out: Record<string, number> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === 'number' && Number.isFinite(v) && v > 0) out[k] = Math.floor(v);
    }
    return out;
  } catch {
    return {};
  }
}

export default function StockInScreen() {
  const theme = useTheme();
  const styles = createStyles(theme);
  const insets = useSafeAreaInsets();
  const { inventory, confirmReceipt } = useInventory();
  const recencyOrder = useRecencyOrder();
  const { action, prefill } = useLocalSearchParams<{ action?: string; prefill?: string }>();

  const [entry, setEntry] = useState<Entry | null>(null);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [prices, setPrices] = useState<Record<string, PriceEntry>>({});

  const openEntry = (imageUri: string) => {
    setQuantities(parsePrefill(prefill));
    setPrices({});
    setEntry({ imageUri });
  };

  const addPhoto = async (fromCamera: boolean) => {
    try {
      const perm = fromCamera
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        showNotice(
          fromCamera ? 'Camera access is off' : 'Photo access is off',
          'Turn it on for BloomStock in Settings, or enter the flowers without a photo.'
        );
        return;
      }

      const result = fromCamera
        ? await ImagePicker.launchCameraAsync({ quality: 0.7 })
        : await ImagePicker.launchImageLibraryAsync({ quality: 0.7, mediaTypes: ['images'] });
      if (result.canceled || !result.assets[0]) return;

      openEntry(await persistImage(result.assets[0].uri));
    } catch {
      showNotice(
        "Couldn't add the photo",
        'Try again, or enter the flowers without a photo.'
      );
    }
  };

  // This route is pushed fresh for each stock-in, so the launch param only needs
  // consuming once per mount. Deferred a tick so the modal finishes presenting
  // before the camera/picker takes over. If the picker is closed or blocked, the
  // buttons on this screen are still there to try again.
  const launched = useRef(false);
  useEffect(() => {
    if (launched.current) return;
    launched.current = true;
    const t = setTimeout(() => {
      if (action === 'camera') void addPhoto(true);
      else if (action === 'upload') void addPhoto(false);
      else if (action === 'manual') openEntry('');
    }, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const hasFlowers = Object.values(quantities).some((q) => q > 0);
  const canSave = hasFlowers || !!entry?.imageUri;

  const stocked = (flowerId: string) => inventory.find((i) => i.flowerId === flowerId);
  const unitFor = (flowerId: string): PriceUnit =>
    prices[flowerId]?.unit ?? stocked(flowerId)?.lastPriceUnit ?? 'stem';
  const setPrice = (flowerId: string, patch: Partial<PriceEntry>) =>
    setPrices((prev) => ({ ...prev, [flowerId]: { ...(prev[flowerId] ?? { text: '' }), ...patch } }));

  const priceNote = (flowerId: string) => {
    const price = parsePrice(prices[flowerId]?.text ?? '');
    if (!price.ok) return 'Check price';
    return price.value === undefined ? undefined : formatUnitPrice(price.value, unitFor(flowerId));
  };

  const renderPrice = (flowerId: string) => {
    const item = stocked(flowerId);
    const lastPrice = item && formatLastPrice(item);
    return (
      <View style={[styles.price, !lastPrice && styles.priceLast]}>
        <View style={styles.priceFields}>
          <View style={styles.priceField}>
            <PriceField
              label="Price (optional)"
              value={prices[flowerId]?.text ?? ''}
              onChange={(text) => setPrice(flowerId, { text })}
            />
          </View>
          <View style={styles.priceField}>
            <Segmented
              label="Per"
              options={UNITS}
              value={unitFor(flowerId)}
              onChange={(unit) => setPrice(flowerId, { unit })}
            />
          </View>
        </View>
        {lastPrice ? <Text style={styles.lastPrice}>Last time: {lastPrice}</Text> : null}
      </View>
    );
  };

  const onCancel = () => {
    void deleteImage(entry?.imageUri);
    setEntry(null);
  };

  const onSave = () => {
    if (!entry || !canSave) return;
    const result = buildReceiptLines(quantities, prices, (id) => stocked(id)?.lastPriceUnit);
    if (!result.ok) {
      showNotice(
        `Check the price for ${result.invalid.map(flowerName).join(', ')}`,
        'Enter it as a number, like 5.99, or leave it empty.'
      );
      return;
    }
    // With a photo and no flowers this files the receipt and leaves stock alone.
    confirmReceipt({ imageUri: entry.imageUri, items: result.lines });
    if (router.canGoBack()) router.back();
    else router.replace('/home');
  };

  return (
    <View style={styles.container}>
      <Text style={styles.hint}>
        Keep a photo of the receipt, add the flowers you bought, or both. The flowers go
        into Inventory when you save.
      </Text>

      <View style={styles.actions}>
        <Pressable style={styles.actionBtn} onPress={() => addPhoto(true)}>
          <Text style={styles.actionText}>Take a photo</Text>
        </Pressable>
        <Pressable style={styles.actionBtn} onPress={() => addPhoto(false)}>
          <Text style={styles.actionText}>Upload a photo</Text>
        </Pressable>
        <Pressable style={styles.actionBtn} onPress={() => openEntry('')}>
          <Text style={styles.actionText}>Enter without a photo</Text>
        </Pressable>
      </View>

      <Modal visible={entry !== null} animationType="slide" onRequestClose={onCancel}>
        <View style={[styles.manualRoot, { paddingTop: insets.top + spacing.lg }]}>
          <Text style={styles.title}>Stock in</Text>
          <Text style={styles.manualHint}>
            {entry?.imageUri
              ? 'Add the flowers you bought, counted in stems, or save just the photo.'
              : 'Add the flowers you bought, counted in stems.'}
          </Text>
          {entry?.imageUri ? (
            <Image
              source={{ uri: entry.imageUri }}
              style={styles.photo}
              contentFit="contain"
              accessibilityLabel="Receipt photo"
            />
          ) : null}
          <View style={styles.manualGrid}>
            <FlowerPickerGrid
              quantities={quantities}
              recencyOrder={recencyOrder}
              renderExpanded={renderPrice}
              selectedNote={priceNote}
              onSetQuantity={(flowerId, quantity) =>
                setQuantities((prev) => {
                  const next = { ...prev };
                  if (quantity > 0) next[flowerId] = quantity;
                  else delete next[flowerId];
                  return next;
                })
              }
            />
          </View>
          <View style={styles.footer}>
            <Pressable style={styles.sheetCancel} onPress={onCancel}>
              <Text style={styles.sheetCancelText}>Cancel</Text>
            </Pressable>
            <Pressable
              style={[styles.confirmBtn, !canSave && styles.confirmBtnDisabled]}
              onPress={onSave}
              disabled={!canSave}
            >
              <Text style={styles.confirmText}>
                {entry?.imageUri && !hasFlowers ? 'Save photo only' : 'Add to inventory'}
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function createStyles(theme: ThemeTokens) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.background, padding: spacing.lg },
    title: { fontFamily: typography.display, fontSize: fontSize.header, fontWeight: '700', letterSpacing: -0.6, color: theme.textPrimary },
    hint: {
      fontFamily: typography.body,
      fontSize: fontSize.body,
      color: theme.textSecondary,
      marginBottom: spacing.lg,
    },
    actions: { gap: spacing.md },
    actionBtn: {
      backgroundColor: theme.surface,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.primary,
      borderRadius: radius.lg,
      paddingVertical: spacing.lg,
      alignItems: 'center',
    },
    actionText: { fontFamily: typography.body, fontSize: fontSize.subtitle, color: theme.primary },
    manualRoot: { flex: 1, backgroundColor: theme.background, paddingHorizontal: spacing.lg },
    manualHint: {
      fontFamily: typography.body,
      fontSize: fontSize.caption,
      color: theme.textSecondary,
      marginTop: spacing.sm,
    },
    photo: {
      height: 140,
      marginTop: spacing.md,
      borderRadius: radius.md,
      backgroundColor: theme.surface,
    },
    price: { marginTop: spacing.md },
    // The form fields carry their own bottom margin, which would double the card's padding.
    priceLast: { marginBottom: -spacing.lg },
    priceFields: { flexDirection: 'row', gap: spacing.md },
    priceField: { flex: 1 },
    lastPrice: {
      marginTop: -spacing.sm,
      fontFamily: typography.body,
      fontSize: fontSize.caption + 1,
      color: theme.textSecondary,
    },
    manualGrid: { flex: 1, marginTop: spacing.md },
    footer: {
      flexDirection: 'row',
      gap: spacing.md,
      paddingVertical: spacing.md,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.border,
    },
    sheetCancel: { paddingVertical: spacing.md, paddingHorizontal: spacing.lg, justifyContent: 'center' },
    sheetCancelText: { fontFamily: typography.body, fontSize: fontSize.body, color: theme.textSecondary },
    confirmBtn: {
      flex: 1,
      backgroundColor: theme.primary,
      borderRadius: radius.md,
      paddingVertical: spacing.md,
      alignItems: 'center',
    },
    confirmBtnDisabled: { opacity: 0.4 },
    confirmText: { color: theme.surface, fontFamily: typography.body, fontSize: fontSize.body, fontWeight: '600' },
  });
}
