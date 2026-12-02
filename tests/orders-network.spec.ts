import type { Route } from '@playwright/test';
import { test, expect } from '../src/fixtures/orderFixtures.js';

test('shows the empty state for an empty order list', async ({ page }) => {
  await page.route('**/api/orders', route => route.fulfill({ json: { orders: [] } }));
  await page.goto('/orders');
  await expect(page.getByRole('status')).toHaveText('No orders found.');
  await expect(page.getByRole('article')).toHaveCount(0);
});

let retryCases: [string, (route: Route) => Promise<void>][] = [
  ['HTTP 500', route => route.fulfill({ status: 500, json: { code: 'INTERNAL_ERROR' } })],
  ['connection failure', route => route.abort('connectionfailed')],
];

for (let [failure, handle] of retryCases) {
  test(`shows an error after ${failure} and recovers on retry`, async ({ page, order }) => {
    // Intercept the first attempt only so Retry reaches the real service.
    await page.route(`**/api/orders/${order.id}`, handle, { times: 1 });
    await page.goto(`/orders?order=${order.id}`);
    await expect(page.getByRole('alert')).toHaveText('Could not load orders.');
    await page.getByRole('button', { name: 'Retry' }).click();
    await expect(page.getByRole('heading', { name: `Order ${order.id}` })).toBeVisible();
    await expect(page.getByRole('alert')).toBeHidden();
  });
}

test('renders a field from a patched server response without changing the saved order', async ({ page, request, order }) => {
  let path = `/api/orders/${order.id}`;
  await page.route(`**${path}`, async route => {
    let response = await route.fetch();
    let json = await response.json();
    await route.fulfill({ response, json: { ...json, total: 4500 } });
  });

  await page.goto(`/orders?order=${order.id}`);
  await expect(page.getByText('Total: $45.00')).toBeVisible();
  let saved = await request.get(path);
  expect(saved.status()).toBe(200);
  expect(await saved.json()).toEqual(order);
});
