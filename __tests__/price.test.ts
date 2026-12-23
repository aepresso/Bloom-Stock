import { formatUnitPrice, parsePrice } from '@/lib/price';

describe('parsePrice', () => {
  it('treats an empty field as no price', () => {
    expect(parsePrice('')).toEqual({ ok: true, value: undefined });
    expect(parsePrice('   ')).toEqual({ ok: true, value: undefined });
  });

  it('accepts whole numbers, dot and comma decimals, and a leading $', () => {
    expect(parsePrice('120')).toEqual({ ok: true, value: 120 });
    expect(parsePrice('45.50')).toEqual({ ok: true, value: 45.5 });
    expect(parsePrice('45,50')).toEqual({ ok: true, value: 45.5 });
    expect(parsePrice('$ 95')).toEqual({ ok: true, value: 95 });
  });

  it('accepts cents typed without a leading zero, and a price of zero', () => {
    expect(parsePrice('.85')).toEqual({ ok: true, value: 0.85 });
    expect(parsePrice(',85')).toEqual({ ok: true, value: 0.85 });
    expect(parsePrice('$.5')).toEqual({ ok: true, value: 0.5 });
    expect(parsePrice('0')).toEqual({ ok: true, value: 0 });
  });

  it('rejects a lone separator and more than two decimals', () => {
    expect(parsePrice('.')).toEqual({ ok: false });
    expect(parsePrice('5.')).toEqual({ ok: false });
    expect(parsePrice('.855')).toEqual({ ok: false });
  });

  it('rejects text that would have saved as NaN', () => {
    expect(parsePrice('abc')).toEqual({ ok: false });
    expect(parsePrice('12.3.4')).toEqual({ ok: false });
    expect(parsePrice('1,200.00')).toEqual({ ok: false });
    expect(parsePrice('-5')).toEqual({ ok: false });
  });
});

describe('formatUnitPrice', () => {
  it('shows two decimals and the unit, with stem when none was recorded', () => {
    expect(formatUnitPrice(5.99, 'bunch')).toBe('$5.99 per bunch');
    expect(formatUnitPrice(0.5, 'stem')).toBe('$0.50 per stem');
    expect(formatUnitPrice(0, undefined)).toBe('$0.00 per stem');
  });
});
