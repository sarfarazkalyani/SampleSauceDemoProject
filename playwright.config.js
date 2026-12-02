import { defineConfig, devices } from '@playwright/test';

let sauceURL = 'https://www.saucedemo.com';
let ordersURL = 'http://127.0.0.1:4317';
let authFile = '.auth/user.json';
let sauce = { baseURL: sauceURL };
let chromium = process.env.PLAYWRIGHT_CHROMIUM_CHANNEL
  ? { ...devices['Desktop Chrome'], channel: process.env.PLAYWRIGHT_CHROMIUM_CHANNEL }
  : devices['Desktop Chrome'];

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 4 : undefined,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: { trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  projects: [
    { name: 'setup', testMatch: 'global.setup.js', use: { ...sauce, ...chromium } },
    // Login cases use fresh sessions. Authenticated projects load the saved state.
    { name: 'sauce-login', testMatch: 'login.spec.js', use: { ...sauce, ...chromium } },
    ...[
      ['chromium', chromium],
      ['firefox', devices['Desktop Firefox']],
      ['webkit', devices['Desktop Safari']],
    ].map(([name, browser]) => ({
      name,
      testMatch: ['inventory.spec.js', 'e2e-checkout.spec.js', 'sauce-browser.spec.js'],
      dependencies: ['setup'],
      use: { ...sauce, ...browser, storageState: authFile },
    })),
    { name: 'orders-api', testMatch: 'orders-api.spec.js', use: { baseURL: ordersURL } },
    {
      name: 'orders-browser',
      testMatch: ['orders-hybrid.spec.js', 'orders-network.spec.js'],
      use: { ...chromium, baseURL: ordersURL },
    },
  ],
  webServer: {
    command: 'node demo-orders/server.js',
    url: ordersURL,
    timeout: 15_000,
  },
});
