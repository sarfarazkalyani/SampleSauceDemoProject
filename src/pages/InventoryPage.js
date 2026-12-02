export class InventoryPage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.productSortSelect = page.locator('[data-test="product-sort-container"]');
    this.inventoryItems = page.locator('[data-test="inventory-item"]');
    this.shoppingCartBadge = page.locator('[data-test="shopping-cart-badge"]');
    this.shoppingCartLink = page.locator('[data-test="shopping-cart-link"]');
  }

  async addItemToCart(itemName) {
    let item = this.inventoryItems.filter({ hasText: itemName });
    await item.getByRole('button', { name: 'Add to cart' }).click();
  }

  async selectSortOption(value) {
    await this.productSortSelect.selectOption(value);
  }

  async getItemPrices() {
    let priceText = await this.inventoryItems.locator('.inventory_item_price').allTextContents();
    return priceText.map(text => Number(text.replace('$', '')));
  }
}
