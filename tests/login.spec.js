import { test, expect } from '../src/fixtures/customFixtures.js';
import { validUser } from '../test-data/users.js';

test('standard user can sign in @smoke', async ({ loginPage, page }) => {
  await loginPage.goto();
  await loginPage.login(validUser.username, validUser.password);
  await expect(page.getByText('Products', { exact: true })).toBeVisible();
  await expect(page).toHaveURL(/\/inventory\.html$/);
});

for (let [username, password, message] of [
  [validUser.username, 'wrong-password', 'Username and password do not match'],
  ['locked_out_user', validUser.password, 'Sorry, this user has been locked out'],
  ['', validUser.password, 'Username is required'],
]) {
  test(`sign-in validation displays "${message}"`, async ({ loginPage }) => {
    await loginPage.goto();
    await loginPage.login(username, password);
    await expect(loginPage.errorMessage).toContainText(message);
  });
}
