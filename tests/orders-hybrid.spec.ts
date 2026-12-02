import { test, expect } from '../src/fixtures/orderFixtures.js';

test('creates through the API, verifies the receipt iframe, and cancels through the UI', async ({ order, page, request }) => {
  await test.step('Verify the API-created order and its embedded receipt', async () => {
    await page.goto(`/orders?order=${order.id}`);
    await expect(page.getByRole('heading', { name: `Order ${order.id}` })).toBeVisible();
    await expect(page.getByText('Status: pending')).toBeVisible();
    await expect(page.getByText('Backpack × 2')).toBeVisible();
    await expect(page.getByText('Total: $59.98')).toBeVisible();

    await page.getByRole('button', { name: 'View receipt' }).click();
    let receipt = page.frameLocator('iframe[title="Receipt preview"]');
    await expect(receipt.getByRole('heading', { name: 'Receipt' })).toBeVisible();
    await expect(receipt.getByText(`Order ${order.id}`)).toBeVisible();
    await expect(receipt.getByText('Backpack × 2')).toBeVisible();
    await expect(receipt.getByText('Total: $59.98')).toBeVisible();
  });

  await test.step('Inspect the browser cancellation and verify it persisted through the API', async () => {
    let path = `/api/orders/${order.id}`;
    // Capture what the UI sends, then forward the real cancellation.
    let intercepted: { path: string; body: unknown }[] = [];
    await page.route(`**${path}`, async route => {
      let browserRequest = route.request();
      if (browserRequest.method() === 'PATCH') {
        intercepted.push({ path: new URL(browserRequest.url()).pathname, body: browserRequest.postDataJSON() });
      }
      await route.continue();
    });

    let [response] = await Promise.all([
      page.waitForResponse(response => new URL(response.url()).pathname === path && response.request().method() === 'PATCH'),
      page.getByRole('button', { name: 'Cancel order' }).click(),
    ]);
    expect(response.status()).toBe(200);
    expect(intercepted).toEqual([{ path, body: { status: 'cancelled' } }]);
    await expect(page.getByText('Status: cancelled')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Cancel order' })).toHaveCount(0);

    let lookup = await request.get(path);
    expect(lookup.status()).toBe(200);
    expect(await lookup.json()).toEqual({ ...order, status: 'cancelled' });
  });
});
