# SauceDemo Playwright Portfolio

[![TypeScript Playwright CI](https://github.com/sarfarazkalyani/SampleSauceDemoProject/actions/workflows/playwright.yml/badge.svg?branch=saucedemo-playwright-typescript&event=push)](https://github.com/sarfarazkalyani/SampleSauceDemoProject/actions/workflows/playwright.yml?query=branch%3Asaucedemo-playwright-typescript+event%3Apush)

[View interactive test report](https://sarfarazkalyani.github.io/SampleSauceDemoProject/typescript/) · [JavaScript version](https://github.com/sarfarazkalyani/SampleSauceDemoProject/tree/saucedemo-playwright-javascript)

A TypeScript Playwright project covering real SauceDemo browser flows and a local orders demo for HTTP API, API-to-UI, iframe, and network tests. The orders demo is a separate app with in-memory data.

## Run locally

Requires Node.js 20 or later.

```sh
npm ci
npx playwright install
npm test
```

| Command | Coverage |
| --- | --- |
| `npm run test:sauce` | SauceDemo sign-in, inventory, cart, checkout, session isolation, logout, and the X popup |
| `npm run test:smoke` | Sign-in and checkout smoke tests, with checkout on Chromium, Firefox, and WebKit |
| `npm run test:api` | Order creation, retrieval, cancellation, JSON validation, and 400/404 responses |
| `npm run test:orders` | API-to-UI order lifecycle, receipt iframe, and network failure and recovery |
| `npm run typecheck` | Check the tests and Orders app with the TypeScript compiler |
| `npm run test:ui` | Playwright UI mode |
| `npx playwright show-report` | HTML report and links to recorded traces |

The SauceDemo suite needs access to www.saucedemo.com. Playwright builds and starts the orders demo on port 4317. The API suite needs no browser or external service. The browser-based orders suite runs on Chromium. To use a locally installed Chrome, set `PLAYWRIGHT_CHROMIUM_CHANNEL=chrome` before running the Chromium projects.

## Start here

- [Hybrid order test](tests/orders-hybrid.spec.ts) creates an order over HTTP, checks the order and embedded receipt, cancels through the browser, inspects the browser request, and confirms the change over HTTP.
- [Network tests](tests/orders-network.spec.ts) stub empty and error responses, abort a connection, verify retry recovery, and use `route.fetch()` to modify a real response.
- [SauceDemo browser tests](tests/sauce-browser.spec.ts) demonstrate storage state, context isolation, logout, and popup handling. The popup test verifies the X destination without depending on the third-party response.
- [Order fixtures](src/fixtures/orderFixtures.ts) create a unique order for each test that needs one and delete it in teardown. SauceDemo setup writes authenticated browser state to the ignored `.auth/` directory, and the sign-in suite uses fresh contexts.

GitHub Actions uploads an HTML report for each run. GitHub Pages displays the latest available report from a successful push to this branch. To inspect a failed run, download its `playwright-report` artifact from the run summary. This branch uses strict TypeScript with named imports. GitHub Actions runs type checking as a separate step.
