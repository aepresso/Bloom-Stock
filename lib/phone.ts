// Phone number display. Orders store digits only (types/index.ts) and search matches
// on those digits, so dashes exist only in what is shown and typed.

/**
 * Add dashes for US-style numbers, including while a number is still being typed:
 * 555-1234, 555-123-4567, 1-555-123-4567. Never drops a digit. Anything that doesn't
 * fit those shapes (a "+" prefix, or too many digits) is shown without dashes.
 */
export function formatPhone(input: string): string {
  const digits = input.replace(/\D/g, '');
  if (input.trim().startsWith('+')) return `+${digits}`;

  // US area codes never start with 1, so a leading 1 is the country code.
  const country = digits.startsWith('1') ? '1' : '';
  const local = digits.slice(country.length);
  if (local.length > 10) return digits;

  const groups =
    local.length <= 7
      ? [local.slice(0, 3), local.slice(3)]
      : [local.slice(0, 3), local.slice(3, 6), local.slice(6)];
  return [country, ...groups].filter(Boolean).join('-');
}

/**
 * Where the cursor belongs after reformatting: behind the same digit it was behind
 * in what the user typed. Counting digits instead of characters keeps it in place
 * when dashes appear, move or disappear.
 */
export function caretAfterFormat(typed: string, caret: number, formatted: string): number {
  let remaining = typed.slice(0, caret).replace(/[^\d+]/g, '').length;
  let position = 0;
  while (remaining > 0 && position < formatted.length) {
    if (formatted[position] !== '-') remaining -= 1;
    position += 1;
  }
  return position;
}
