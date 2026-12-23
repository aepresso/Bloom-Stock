import { receiptItemCount } from '@/lib/receipts';
import { globalSearch } from '@/lib/search';
import type { StockingReceipt } from '@/types';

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
