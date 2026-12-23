import { parsePrice } from '@/lib/price';
import type { InventoryItem, PriceUnit, StockingReceipt } from '@/types';

/** One flower being stocked in. Quantity is always stems, even when the price is per bunch. */
export type ReceiptLine = {
  flowerId: string;
  quantity: number;
  price?: number;
  priceUnit?: PriceUnit;
};

/** What she has typed for one flower's price. No unit means she hasn't chosen one. */
export type PriceEntry = { text: string; unit?: PriceUnit };

export type ReceiptLines =
  | { ok: true; lines: ReceiptLine[] }
  | { ok: false; invalid: string[] };

/**
 * Turns what she typed into receipt lines. Flowers without a quantity are skipped before
 * their price is checked, so a leftover price on a removed flower can't block saving.
 */
export function buildReceiptLines(
  quantities: Record<string, number>,
  entries: Record<string, PriceEntry>,
  lastUnit: (flowerId: string) => PriceUnit | undefined
): ReceiptLines {
  const lines: ReceiptLine[] = [];
  const invalid: string[] = [];
  for (const [flowerId, quantity] of Object.entries(quantities)) {
    if (quantity <= 0) continue;
    const entry = entries[flowerId];
    const price = parsePrice(entry?.text ?? '');
    if (!price.ok) invalid.push(flowerId);
    else if (price.value === undefined) lines.push({ flowerId, quantity });
    else {
      const priceUnit = entry?.unit ?? lastUnit(flowerId) ?? 'stem';
      lines.push({ flowerId, quantity, price: price.value, priceUnit });
    }
  }
  return invalid.length > 0 ? { ok: false, invalid } : { ok: true, lines };
}

/** A line's price with its unit, or nothing. A unit alone says nothing about cost. */
export function linePrice(line: ReceiptLine): Pick<ReceiptLine, 'price' | 'priceUnit'> {
  if (line.price == null) return {};
  return { price: line.price, priceUnit: line.priceUnit ?? 'stem' };
}

/**
 * Adds a line to a flower's stock. Last price, unit and date change together or not at all:
 * changing only the unit would turn "$5.99 per bunch" into "$5.99 per stem".
 */
export function applyReceiptLine(item: InventoryItem, line: ReceiptLine, now: string): InventoryItem {
  const stocked = { ...item, totalStock: item.totalStock + line.quantity };
  const { price, priceUnit } = linePrice(line);
  if (price == null) return stocked;
  return { ...stocked, lastPrice: price, lastPriceUnit: priceUnit, lastReceiptDate: now };
}

/** "3 items", or "Photo only" for a receipt filed without any flowers. */
export function receiptItemCount(receipt: StockingReceipt): string {
  const count = receipt.parsedItems.length;
  if (count === 0) return 'Photo only';
  return `${count} item${count === 1 ? '' : 's'}`;
}
