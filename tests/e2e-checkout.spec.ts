import { test, expect } from '../src/fixtures/customFixtures.js';
import { checkoutData } from '../test-data/users.js';

// Include browser startup and the multi-page cart setup in the checkout time budget.
test.describe.configure({ timeout: 60_000 });

test.beforeEach(async ({ page, inventoryPage, cartPage }) => {
  await page.goto('/inventory.html');
  await inventoryPage.addItemToCart('Sauce Labs Backpack');
  await inventoryPage.shoppingCartLink.click();
  await cartPage.proceedToCheckout();
});

test('completes a checkout with the expected order total @smoke', async ({ checkoutPage }) => {
  await checkoutPage.fillInformation(checkoutData.firstName, checkoutData.lastName, checkoutData.postalCode);
  await expect(checkoutPage.orderItems).toHaveCount(1);
  await expect(checkoutPage.orderItems).toContainText('Sauce Labs Backpack');
  await expect(checkoutPage.subtotal).toHaveText('Item total: $29.99');
  await expect(checkoutPage.tax).toHaveText('Tax: $2.40');
  await expect(checkoutPage.total).toHaveText('Total: $32.39');
  await checkoutPage.completeOrder();
  await expect(checkoutPage.completeHeader).toHaveText('Thank you for your order!');
});

test('requires a postal code before checkout can continue', async ({ checkoutPage, page }) => {
  await checkoutPage.fillInformation(checkoutData.firstName, checkoutData.lastName, '');
  await expect(checkoutPage.errorMessage).toHaveText('Error: Postal Code is required');
  await expect(page).toHaveURL(/\/checkout-step-one\.html$/);
});
