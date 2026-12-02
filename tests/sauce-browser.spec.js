import { test, expect } from '@playwright/test';

test('saved session opens inventory while a fresh context requires login', async ({ page, browser, baseURL }) => {
  await page.goto('/inventory.html');
  await expect(page.getByText('Products', { exact: true })).toBeVisible();

  // The browser fixture inherits project options, so explicitly clear the saved state.
  let guest = await browser.newContext({ baseURL, storageState: { cookies: [], origins: [] } });
  try {
    let guestPage = await guest.newPage();
    await guestPage.goto('/inventory.html');
    await expect(guestPage.locator('[data-test="login-button"]')).toBeVisible();
    await expect(guestPage.locator('[data-test="error"]')).toContainText('when you are logged in');
    await expect(guestPage).toHaveURL(new URL('/', baseURL).href);
  } finally {
    await guest.close();
  }
});

test('logging out from the menu blocks inventory access', async ({ page }) => {
  await page.goto('/inventory.html');
  let menu = page.getByRole('button', { name: 'Open Menu' });
  let logout = page.getByRole('navigation').getByRole('button', { name: 'Logout' });
  // Retry opening only while the menu is closed. Submit logout once.
  await expect(async () => {
    if (await logout.isVisible()) return;
    await menu.click({ timeout: 2_000 });
    await expect(logout).toBeVisible({ timeout: 1_500 });
  }).toPass({ timeout: 12_000 });
  await logout.click();
  await expect(page.locator('[data-test="login-button"]')).toBeVisible();
  await page.goto('/inventory.html');
  await expect(page.locator('[data-test="login-button"]')).toBeVisible();
});

test('the X footer link opens Sauce Labs in a new tab', async ({ page, context }) => {
  await page.goto('/inventory.html');
  let destination = 'https://x.com/saucelabs';
  // A context route can intercept the first navigation from the new tab.
  await context.route(destination, route => route.fulfill({ status: 200, body: 'Sauce Labs on X' }));

  let link = page.getByRole('link', { name: 'X', exact: true });
  await expect(link).toHaveAttribute('href', destination);
  // Register the listener before clicking so a fast popup cannot be missed.
  let [popup] = await Promise.all([page.waitForEvent('popup'), link.click()]);
  await expect(popup).toHaveURL(destination);
  await expect(page).toHaveURL(/\/inventory\.html$/);
});
