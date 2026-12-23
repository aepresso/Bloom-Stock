// Parsing the free-text "Total price" field (order wizard and order detail).
//
// The field used to be saved as Number(text), so anything that wasn't a plain
// number (a comma decimal from a European keyboard, a stray "$", letters typed on
// web where there is no numeric keyboard) became NaN and showed as "$NaN".

export type PriceParse = { ok: true; value: number | undefined } | { ok: false };

/**
 * Empty input is valid and means "no price yet". Accepts a leading "$", spaces,
 * and a single comma or dot as the decimal separator. Rejects negatives, anything
 * non-numeric, and thousands separators (ambiguous between locales).
 */
export function parsePrice(input: string): PriceParse {
  const text = input.trim().replace(/^\$\s*/, '');
  if (text === '') return { ok: true, value: undefined };
  if (!/^\d+([.,]\d{1,2})?$/.test(text)) return { ok: false };
  const value = Number(text.replace(',', '.'));
  return Number.isFinite(value) ? { ok: true, value } : { ok: false };
}
