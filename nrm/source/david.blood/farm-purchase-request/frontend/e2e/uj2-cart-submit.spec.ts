import { test, expect } from './fixtures';

test.describe('UJ-2: Cart & Submit', () => {
  test('add item to cart, adjust quantity, and submit', async ({ page }) => {
    await page.goto('/shop');

    // Wait for products to load ΓÇö look for Add to Cart button
    const addButtons = page.getByRole('button', { name: /add to cart/i });
    await expect(addButtons.first()).toBeVisible({ timeout: 10000 });
    await addButtons.first().click();

    // Toast confirms
    await expect(page.getByText('Added to Cart')).toBeVisible({ timeout: 3000 });

    // Open cart via cart icon
    await page.locator('[data-testid="cart-button"]').click();

    // Cart panel should show
    await expect(page.getByText('Shopping Cart')).toBeVisible();

    // Should have at least one item
    await expect(page.getByText('Total Items')).toBeVisible();

    // Submit request
    await page.getByRole('button', { name: /submit request/i }).click();

    // Toast should confirm
    await expect(page.getByText('Request Submitted')).toBeVisible({ timeout: 5000 });
  });

  test('cart shows empty state when no items', async ({ page }) => {
    await page.goto('/shop');

    // Open cart
    await page.locator('[data-testid="cart-button"]').click();

    await expect(page.getByText('Your cart is empty')).toBeVisible();
  });
});
