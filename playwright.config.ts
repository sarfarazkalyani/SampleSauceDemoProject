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
    { name: 'setup', testMatch: 'global.setup.ts', use: { ...sauce, ...chromium } },
    // Login cases use fresh sessions. Authenticated projects load the saved state.
    { name: 'sauce-login', testMatch: 'login.spec.ts', use: { ...sauce, ...chromium } },
    ...Object.entries({
      chromium,
      firefox: devices['Desktop Firefox'],
      webkit: devices['Desktop Safari'],
    }).map(([name, browser]) => ({
      name,
      testMatch: ['inventory.spec.ts', 'e2e-checkout.spec.ts', 'sauce-browser.spec.ts'],
      dependencies: ['setup'],
      use: { ...sauce, ...browser, storageState: authFile },
    })),
    { name: 'orders-api', testMatch: 'orders-api.spec.ts', use: { baseURL: ordersURL } },
    {
      name: 'orders-browser',
      testMatch: ['orders-hybrid.spec.ts', 'orders-network.spec.ts'],
      use: { ...chromium, baseURL: ordersURL },
    },
  ],
  webServer: {
    command: 'npm run build:orders && node .orders-build/server.js',
    url: ordersURL,
    timeout: 15_000,
  },
});
