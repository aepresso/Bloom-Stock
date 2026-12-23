import type { StockingReceipt } from '@/types';

/** "3 items", or "Photo only" for a receipt filed without any flowers. */
export function receiptItemCount(receipt: StockingReceipt): string {
  const count = receipt.parsedItems.length;
  if (count === 0) return 'Photo only';
  return `${count} item${count === 1 ? '' : 's'}`;
}
