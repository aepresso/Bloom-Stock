import { applyReceiptLine, buildReceiptLines, linePrice, receiptItemCount } from '@/lib/receipts';
import { globalSearch } from '@/lib/search';
import type { InventoryItem, StockingReceipt } from '@/types';

function receipt(flowerIds: string[]): StockingReceipt {
  return {
    id: 'r1',
    ownerId: 'default-user',
    submittedAt: '2026-06-10T12:00:00.000Z',
    imageUri: 'data:image/jpeg;base64,AA',
    parsedItems: flowerIds.map((id) => ({
      rawText: '',
      matchedFlowerId: id,
      quantity: 1,
      confirmed: true,
    })),
    confirmed: true,
  };
}

describe('receiptItemCount', () => {
  it('counts flowers and names a receipt that has only a photo', () => {
    expect(receiptItemCount(receipt(['tulip', 'peony']))).toBe('2 items');
    expect(receiptItemCount(receipt(['tulip']))).toBe('1 item');
    expect(receiptItemCount(receipt([]))).toBe('Photo only');
  });
});

it('searching flowers skips photo-only receipts without failing', () => {
  const results = globalSearch('tulip', [], [receipt([]), { ...receipt(['tulip']), id: 'r2' }]);
  expect(results.filter((r) => r.kind === 'receipt')).toHaveLength(1);
});

describe('buildReceiptLines', () => {
  const noLastUnit = () => undefined;

  it('leaves price and unit off when no price was typed, even if a unit was chosen', () => {
    const result = buildReceiptLines({ tulip: 10 }, { tulip: { text: ' ', unit: 'bunch' } }, noLastUnit);
    expect(result).toEqual({ ok: true, lines: [{ flowerId: 'tulip', quantity: 10 }] });
  });

  it('uses the chosen unit, then the last unit, then stem', () => {
    const result = buildReceiptLines(
      { tulip: 1, peony: 1, rose: 1 },
      { tulip: { text: '1', unit: 'stem' }, peony: { text: '2' }, rose: { text: '.85' } },
      (id) => (id === 'rose' ? undefined : 'bunch')
    );
    expect(result).toEqual({
      ok: true,
      lines: [
        { flowerId: 'tulip', quantity: 1, price: 1, priceUnit: 'stem' },
        { flowerId: 'peony', quantity: 1, price: 2, priceUnit: 'bunch' },
        { flowerId: 'rose', quantity: 1, price: 0.85, priceUnit: 'stem' },
      ],
    });
  });

  it('ignores flowers without a quantity, whatever their price says', () => {
    const result = buildReceiptLines(
      { tulip: 3, peony: 0 },
      { peony: { text: 'abc' }, rose: { text: '5' } },
      noLastUnit
    );
    expect(result).toEqual({ ok: true, lines: [{ flowerId: 'tulip', quantity: 3 }] });
  });

  it('returns every flower with an invalid price and no lines', () => {
    const result = buildReceiptLines(
      { tulip: 3, peony: 1, rose: 2 },
      { tulip: { text: 'abc' }, peony: { text: '4' }, rose: { text: '-1' } },
      noLastUnit
    );
    expect(result).toEqual({ ok: false, invalid: ['tulip', 'rose'] });
  });
});

describe('applyReceiptLine', () => {
  const now = '2026-12-23T12:00:00.000Z';
  const item: InventoryItem = {
    flowerId: 'tulip',
    ownerId: 'default-user',
    totalStock: 4,
    allocatedStock: 1,
    lastPrice: 5.99,
    lastPriceUnit: 'bunch',
    lastReceiptDate: '2026-12-01T12:00:00.000Z',
  };

  it('adds stock and replaces price, unit and date together', () => {
    const line = { flowerId: 'tulip', quantity: 10, price: 0.75, priceUnit: 'stem' as const };
    expect(applyReceiptLine(item, line, now)).toEqual({
      ...item,
      totalStock: 14,
      lastPrice: 0.75,
      lastPriceUnit: 'stem',
      lastReceiptDate: now,
    });
  });

  it('keeps price, unit and date when there is no price, even if a unit was sent', () => {
    const line = { flowerId: 'tulip', quantity: 10, priceUnit: 'stem' as const };
    expect(applyReceiptLine(item, line, now)).toEqual({ ...item, totalStock: 14 });
  });

  it('records a price of zero', () => {
    const line = { flowerId: 'tulip', quantity: 1, price: 0, priceUnit: 'bunch' as const };
    expect(applyReceiptLine(item, line, now)).toMatchObject({ lastPrice: 0, lastReceiptDate: now });
  });

  it('adds the same stock with and without a price', () => {
    const plain = applyReceiptLine(item, { flowerId: 'tulip', quantity: 7 }, now);
    const priced = applyReceiptLine(item, { flowerId: 'tulip', quantity: 7, price: 99, priceUnit: 'bunch' }, now);
    expect(priced.totalStock).toBe(plain.totalStock);
  });
});

it('linePrice drops a unit that has no price', () => {
  expect(linePrice({ flowerId: 'tulip', quantity: 1, priceUnit: 'bunch' })).toEqual({});
  expect(linePrice({ flowerId: 'tulip', quantity: 1, price: 2 })).toEqual({ price: 2, priceUnit: 'stem' });
});
