import { test, expect, sampleItems } from '../src/fixtures/orderFixtures.js';

test('creates an order with a server-calculated total and retrieves it', async ({ request, order }) => {
  expect(order).toEqual({
    id: expect.stringMatching(/^[\da-f-]{36}$/),
    status: 'pending',
    total: 5998,
    items: [{ ...sampleItems[0], name: 'Backpack', unitPrice: 2999 }],
  });

  let response = await request.get(`/api/orders/${order.id}`);
  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toContain('application/json');
  expect(await response.json()).toEqual(order);
});

test('cancels an order and persists the new status', async ({ request, order }) => {
  let path = `/api/orders/${order.id}`;
  let response = await request.patch(path, { data: { status: 'cancelled' } });
  expect(response.status()).toBe(200);
  let cancelled = { ...order, status: 'cancelled' };
  expect(await response.json()).toEqual(cancelled);

  let lookup = await request.get(path);
  expect(lookup.status()).toBe(200);
  expect(await lookup.json()).toEqual(cancelled);
});

for (let [label, data] of [
  ['missing items', {}],
  ['zero quantity', { items: [{ productId: 'backpack', quantity: 0 }] }],
  ['negative quantity', { items: [{ productId: 'backpack', quantity: -1 }] }],
  ['unknown product', { items: [{ productId: 'unknown', quantity: 1 }] }],
]) {
  test(`rejects an order with ${label}`, async ({ request }) => {
    let response = await request.post('/api/orders', { data });
    expect(response.status()).toBe(400);
    expect(await response.json()).toEqual({ code: 'INVALID_ITEMS' });
  });
}

test('returns a JSON 404 for lookup and cancellation of an unknown order', async ({ request }) => {
  let path = '/api/orders/nonexistent';
  let responses = await Promise.all([
    request.get(path),
    request.patch(path, { data: { status: 'cancelled' } }),
  ]);
  for (let response of responses) {
    expect(response.status()).toBe(404);
    expect(await response.json()).toEqual({ code: 'ORDER_NOT_FOUND' });
  }
});
