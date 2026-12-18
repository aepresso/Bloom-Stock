// Home search ranking: a repeat customer's archived orders must not push the order
// she is working on now out of the capped result list.

import { globalSearch } from '@/lib/search';
import { DEFAULT_OWNER_ID, type Order } from '@/types';

function order(id: string, status: Order['status'], dueDate: string): Order {
  return {
    id,
    ownerId: DEFAULT_OWNER_ID,
    customerName: 'Smith',
    dueDate,
    deliveryType: 'pickup',
    paymentStatus: 'paid',
    flowers: [{ flowerId: 'peony', quantity: 1, fulfilledQuantity: 0 }],
    status,
    createdAt: '2026-01-01T00:00:00.000Z',
    archivedAt: status === 'archived' ? `${dueDate}T12:00:00.000Z` : undefined,
  };
}

describe('globalSearch order ranking', () => {
  it('lists active orders before archived ones even when older ones come first', () => {
    const archived = ['01', '02', '03', '04', '05', '06'].map((m) =>
      order(`a${m}`, 'archived', `2026-${m}-10`)
    );
    const active = order('current', 'active', '2026-12-20');
    const results = globalSearch('smith', [...archived, active], []);
    const ids = results.flatMap((r) => (r.kind === 'order' ? [r.order.id] : []));
    expect(ids[0]).toBe('current');
    expect(ids).toHaveLength(5);
  });

  it('orders archived results most recent first', () => {
    const results = globalSearch(
      'smith',
      [order('old', 'archived', '2026-02-01'), order('new', 'archived', '2026-11-01')],
      []
    );
    const ids = results.flatMap((r) => (r.kind === 'order' ? [r.order.id] : []));
    expect(ids).toEqual(['new', 'old']);
  });
});
