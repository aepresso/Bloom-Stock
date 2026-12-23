import { parsePrice } from '@/lib/price';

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

  it('rejects text that would have saved as NaN', () => {
    expect(parsePrice('abc')).toEqual({ ok: false });
    expect(parsePrice('12.3.4')).toEqual({ ok: false });
    expect(parsePrice('1,200.00')).toEqual({ ok: false });
    expect(parsePrice('-5')).toEqual({ ok: false });
  });
});
