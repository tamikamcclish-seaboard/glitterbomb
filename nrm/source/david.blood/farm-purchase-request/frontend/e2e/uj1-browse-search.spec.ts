import { test, expect } from './fixtures';

test.describe('UJ-1: Browse & Search', () => {
  test('shows category cards on shop home', async ({ page }) => {
    await page.goto('/shop');
    await expect(page.getByText('Shop')).toBeVisible();
    // Should show category cards
    await expect(page.getByText('Farm Supplies')).toBeVisible();
    await expect(page.getByText('Equipment & Parts')).toBeVisible();
  });

  test('navigates to category view on card click', async ({ page }) => {
    await page.goto('/shop');
    await page.getByText('Farm Supplies').first().click();
    await expect(page).toHaveURL(/\/shop\/farm-supplies/);
    await expect(page.getByText('Farm Supplies').first()).toBeVisible();
  });

  test('search filters items', async ({ page }) => {
    await page.goto('/shop');
    const searchInput = page.getByPlaceholder('Search items...');
    await searchInput.fill('vinyl');
    // Should show search results
    await expect(page.getByText('Search Results')).toBeVisible({ timeout: 5000 });
  });

  test('breadcrumb navigates back to shop', async ({ page }) => {
    await page.goto('/shop/farm-supplies');
    await page.getByRole('link', { name: 'Shop' }).click();
    await expect(page).toHaveURL(/\/shop$/);
  });
});
