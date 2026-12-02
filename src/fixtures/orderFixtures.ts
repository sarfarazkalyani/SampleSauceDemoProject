import { test as base, expect } from '@playwright/test';

import type { Order, OrderItemInput } from '../../demo-orders/orderTypes.js';

export let sampleItems: OrderItemInput[] = [{ productId: 'backpack', quantity: 2 }];

export let test = base.extend<{ order: Order }>({
  order: async ({ request }, use) => {
    let response = await request.post('/api/orders', { data: { items: sampleItems } });
    expect(response.status()).toBe(201);
    let order: Order = await response.json();
    try {
      await use(order);
    } finally {
      // Clean up the test order even if a test assertion fails.
      let cleanup = await request.delete(`/api/orders/${order.id}`);
      expect(cleanup.status()).toBe(204);
    }
  },
});

export { expect };
