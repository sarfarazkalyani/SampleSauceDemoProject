import { test as setup, expect } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { LoginPage } from '../src/pages/LoginPage.js';
import { validUser } from '../test-data/users.js';

setup('save a signed-in SauceDemo session', async ({ page }) => {
  let loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.login(validUser.username, validUser.password);
  await expect(page).toHaveURL(/\/inventory\.html$/);
  await mkdir('.auth', { recursive: true });
  await page.context().storageState({ path: '.auth/user.json' });
});
