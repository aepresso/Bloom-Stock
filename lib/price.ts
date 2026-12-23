// Parsing and showing prices: an order's total, and what a flower cost per stem or bunch.
//
// Price fields used to be saved as Number(text), so anything that wasn't a plain
// number (a comma decimal from a European keyboard, a stray "$", letters typed on
// web where there is no numeric keyboard) became NaN and showed as "$NaN".

import type { InventoryItem, PriceUnit } from '@/types';

export type PriceParse = { ok: true; value: number | undefined } | { ok: false };

/**
 * Empty input is valid and means "no price yet". Accepts a leading "$", spaces,
 * a single comma or dot as the decimal separator, and cents without a leading zero
 * (".85", common for the price of one stem). Rejects negatives, anything
 * non-numeric, and thousands separators (ambiguous between locales).
 */
export function parsePrice(input: string): PriceParse {
  const text = input.trim().replace(/^\$\s*/, '');
  if (text === '') return { ok: true, value: undefined };
  if (!/^(\d+([.,]\d{1,2})?|[.,]\d{1,2})$/.test(text)) return { ok: false };
  const value = Number(text.replace(',', '.'));
  return Number.isFinite(value) ? { ok: true, value } : { ok: false };
}

/** "$5.99 per bunch". Prices are never converted between stems and bunches. */
export function formatUnitPrice(price: number, unit: PriceUnit | undefined): string {
  return `$${price.toFixed(2)} per ${unit ?? 'stem'}`;
}

/** A flower's last price with its date, like "$5.99 per bunch, Dec 20". Undefined if it has none. */
export function formatLastPrice(
  item: Pick<InventoryItem, 'lastPrice' | 'lastPriceUnit' | 'lastReceiptDate'>
): string | undefined {
  if (item.lastPrice == null) return undefined;
  const price = formatUnitPrice(item.lastPrice, item.lastPriceUnit);
  const date = item.lastReceiptDate ? new Date(item.lastReceiptDate) : undefined;
  if (!date || Number.isNaN(date.getTime())) return price;
  return `${price}, ${date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`;
}
