import { test, expect } from '../src/fixtures/customFixtures.js';

test.beforeEach(async ({ page }) => {
  await page.goto('/inventory.html');
});

test('sorts the full inventory by price in both directions', async ({ inventoryPage }) => {
  for (let [option, compare] of [['lohi', (a, b) => a - b], ['hilo', (a, b) => b - a]]) {
    await inventoryPage.selectSortOption(option);
    let prices = await inventoryPage.getItemPrices();
    expect(prices.length).toBeGreaterThan(1);
    expect(new Set(prices).size).toBeGreaterThan(1);
    expect(prices).toEqual([...prices].sort(compare));
  }
});

test('adds and removes an item from the cart', async ({ inventoryPage, cartPage, page }) => {
  await inventoryPage.addItemToCart('Sauce Labs Backpack');
  await expect(inventoryPage.shoppingCartBadge).toHaveText('1');
  await inventoryPage.shoppingCartLink.click();
  await expect(cartPage.cartItems).toHaveCount(1);
  await expect(cartPage.cartItems).toContainText('Sauce Labs Backpack');
  await cartPage.cartItems.getByRole('button', { name: 'Remove' }).click();
  await expect(cartPage.cartItems).toHaveCount(0);
  await expect(page.locator('[data-test="shopping-cart-badge"]')).toHaveCount(0);
});
