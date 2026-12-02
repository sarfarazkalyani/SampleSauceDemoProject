# SauceDemo Playwright Test Specification

## Scope and execution

The SauceDemo suite tests the public storefront at `https://www.saucedemo.com`. The API, hybrid, iframe, and order network cases target the companion application at `http://127.0.0.1:4317`. The companion service stores orders in memory and is started by Playwright.

Use Node.js 20 or later. Run `npm ci`, `npx playwright install`, and `npm test`. The [README](README.md) lists commands for individual suites. The [Playwright configuration](playwright.config.ts) defines the browser projects and reporting.

| Test area | Configured execution |
| --- | --- |
| Authentication setup and sign-in | Chromium. Sign-in cases use fresh browser contexts. |
| Authenticated storefront | Chromium, Firefox, and WebKit. Each project depends on authentication setup and loads `.auth/user.json`. |
| Orders API | HTTP requests through Playwright's `request` fixture. |
| Hybrid and order network | Chromium against the local Orders app. |

Each local order fixture creates a unique order and deletes it after the test. Expected results below describe the behavior under test. Browser configuration indicates intended coverage.

## Requirements

| ID | Requirement | Test cases |
| --- | --- | --- |
| SD-R1 | Accept valid storefront credentials and provide specific feedback for invalid, locked-out, and incomplete sign-in attempts. | SD-01–04 |
| SD-R2 | Reuse a valid saved session, isolate a fresh browser context, and require sign-in after logout. | SD-05–07 |
| SD-R3 | Sort the entire inventory by price in either direction and reflect item additions and removals in the cart. | SD-08–09 |
| SD-R4 | Require a postal code and display accurate totals and confirmation for a completed checkout. | SD-10–11 |
| SD-R5 | Open the Sauce Labs X profile in a separate browser tab. | SD-12 |
| API-R1 | Create and retrieve an order with a generated ID, line items, and a server-calculated total. | API-01 |
| API-R2 | Cancel an order and persist its new status. | API-02 |
| API-R3 | Return stable JSON errors and exact HTTP statuses for invalid items and unknown order IDs. | API-03–07 |
| HY-R1 | Display an API-created order and its embedded receipt, and persist a cancellation submitted from the browser. | HY-01 |
| NET-R1 | Display an empty state, recover after an HTTP or connection failure, and render fields received in the response. | NET-01–04 |

## SauceDemo browser cases

### SD-01–04 — Sign-in and input validation

Source [login.spec.ts](tests/login.spec.ts). Start each case in a fresh context. Use the public demo password from [users.ts](test-data/users.ts) except where specified.

| Case | Test steps | Expected results |
| --- | --- | --- |
| SD-01 — Valid user | Open the login page, enter the standard username and demo password, and select **Login**. | The URL ends in `/inventory.html` and **Products** is visible. |
| SD-02 — Incorrect password | Open the login page, enter the standard username and an incorrect password, and select **Login**. | The error says the username and password do not match. |
| SD-03 — Locked-out user | Open the login page, enter `locked_out_user` and the demo password, and select **Login**. | The error says the user has been locked out. |
| SD-04 — Missing username | Open the login page, leave the username blank, enter the demo password, and select **Login**. | The error contains **Username is required**. |

### SD-05–07 — Saved authentication, isolation, and logout

Sources [global.setup.ts](tests/global.setup.ts) and [sauce-browser.spec.ts](tests/sauce-browser.spec.ts).

| Case | Test steps | Expected results |
| --- | --- | --- |
| SD-05 — Save authentication | Sign in as the standard user. Wait for inventory, then save the browser context state. | The URL ends in `/inventory.html` and the setup writes `.auth/user.json` for the dependent projects. |
| SD-06 — Isolate a fresh context | 1. Visit `/inventory.html` with the saved session.<br>2. Create a second context with empty cookies and origins, then visit the same URL.<br>3. Close the second context. | 1. **Products** is visible.<br>2. The second context redirects to the login page and displays a sign-in-required error. |
| SD-07 — Logout and revisit | 1. Open inventory with the saved session.<br>2. Click **Open Menu**, then select **Logout**.<br>3. Revisit `/inventory.html`. | 2. The login control is visible after logout.<br>3. Inventory access requires login again. |

### SD-08–09 — Inventory and cart

Source [inventory.spec.ts](tests/inventory.spec.ts). Start on inventory with the saved session.

| Case | Test steps | Expected results |
| --- | --- | --- |
| SD-08 — Price sorting | 1. Select price low to high and read all displayed prices.<br>2. Select price high to low and read all displayed prices again. | Each result contains multiple items and at least two distinct prices. The complete lists are in ascending and descending order respectively. |
| SD-09 — Add and remove | 1. Add **Sauce Labs Backpack**.<br>2. Open the cart.<br>3. Remove the backpack. | 1. The cart badge shows `1`.<br>2. The cart contains exactly one item, the backpack.<br>3. The cart contains zero items and the badge disappears. |

### SD-10–11 — Checkout

Source [e2e-checkout.spec.ts](tests/e2e-checkout.spec.ts). Start from authenticated inventory, add **Sauce Labs Backpack**, open the cart, and select **Checkout**.

| Case | Test steps | Expected results |
| --- | --- | --- |
| SD-10 — Complete checkout | 1. Enter John, Doe, and postal code `12345`, then select **Continue**.<br>2. Review the summary and select **Finish**. | 1. The overview lists the backpack only. Item total is $29.99, tax is $2.40, and total is $32.39.<br>2. The confirmation says **Thank you for your order!** |
| SD-11 — Postal code required | Enter John and Doe, leave the postal code blank, then select **Continue**. | **Error: Postal Code is required** appears and the URL stays on `/checkout-step-one.html`. |

### SD-12 — X footer popup

Source [sauce-browser.spec.ts](tests/sauce-browser.spec.ts). Use the saved session.

| Step | Action | Expected result |
| --- | --- | --- |
| 1 | Open inventory, stub the X destination at browser-context level, and inspect the **X** link. | The link points to `https://x.com/saucelabs`. |
| 2 | Begin waiting for the popup event, then click **X**. | A new tab opens at the expected destination and the original tab stays on `/inventory.html`. |

## Orders API cases

Source [orders-api.spec.ts](tests/orders-api.spec.ts). All paths are relative to the local Orders service. Money values in JSON are in cents. The sample order contains two units of product `backpack` at `2999` cents each.

| Case | Test steps | Expected results |
| --- | --- | --- |
| API-01 — Create and retrieve | 1. POST the sample items to `/api/orders`.<br>2. GET `/api/orders/{id}` using the returned ID. | 1. HTTP `201` and a JSON order with a generated ID, status `pending`, a Backpack line with quantity `2`, unit price `2999`, and total `5998`.<br>2. HTTP `200`, JSON content type, and a body equal to the created order. |
| API-02 — Cancel and retrieve | 1. Create a fresh order.<br>2. PATCH `/api/orders/{id}` with `{ "status": "cancelled" }`.<br>3. GET the same order. | 1. HTTP `201`.<br>2. HTTP `200` and the original fields with status `cancelled`.<br>3. HTTP `200` and the same cancelled order. |
| API-03 — Missing items | POST an empty JSON object to `/api/orders`. | HTTP `400` and `{ "code": "INVALID_ITEMS" }`. |
| API-04 — Zero quantity | POST a Backpack line with quantity `0`. | HTTP `400` and `{ "code": "INVALID_ITEMS" }`. |
| API-05 — Negative quantity | POST a Backpack line with quantity `-1`. | HTTP `400` and `{ "code": "INVALID_ITEMS" }`. |
| API-06 — Unknown product | POST product ID `unknown` with quantity `1`. | HTTP `400` and `{ "code": "INVALID_ITEMS" }`. |
| API-07 — Unknown order | GET `/api/orders/nonexistent`, then PATCH the same ID with status `cancelled`. | Both requests return HTTP `404` and `{ "code": "ORDER_NOT_FOUND" }`. |

## Hybrid API and browser case

### HY-01 — Verify an embedded receipt and cancel through the UI

Source [orders-hybrid.spec.ts](tests/orders-hybrid.spec.ts).

| Step | Action | Expected result |
| --- | --- | --- |
| 1 | POST the sample order using the API fixture, then open `/orders?order={id}` in the browser. | Creation returns HTTP `201`. The page shows the same order ID, `pending` status, **Backpack × 2**, and **$59.98**. |
| 2 | Select **View receipt** and locate the receipt using `frameLocator()`. | The iframe displays **Receipt**, the matching order ID, **Backpack × 2**, and **$59.98**. |
| 3 | Intercept the order route and select **Cancel order**. Capture the request with `route.request()` and forward it with `route.continue()`. | The browser sends a PATCH to the correct order path with `{ "status": "cancelled" }` and receives HTTP `200`. The UI shows `cancelled` and the cancel button disappears. |
| 4 | GET the order through the API fixture. | HTTP `200`. The saved order matches the original data with status `cancelled`. |

## Orders network cases

Source [orders-network.spec.ts](tests/orders-network.spec.ts). Recovery cases intercept only the first lookup so **Retry** reaches the local service.

| Case | Test steps | Expected results |
| --- | --- | --- |
| NET-01 — Empty list | Use `route.fulfill()` to return `{ "orders": [] }` for `GET /api/orders`, then open the orders page. | **No orders found.** is displayed and no order cards render. |
| NET-02 — HTTP error and recovery | Create a sample order. Fulfill its first lookup with HTTP `500` and open the order page. Select **Retry**. | **Could not load orders.** appears after the first lookup. After retry, the real order is visible and the error is hidden. |
| NET-03 — Connection failure and recovery | Create a sample order. Abort its first lookup with `route.abort('connectionfailed')`, then open the order page and select **Retry**. | The same error and recovery are visible after a connection failure. |
| NET-04 — Modified response | Create a sample order. On browser lookup, call `route.fetch()`, replace the total with `4500`, and fulfill with the modified JSON. Read the saved order directly through the API. | The browser shows **$45.00**. The direct API lookup returns HTTP `200` and the original order with total `5998`. |
