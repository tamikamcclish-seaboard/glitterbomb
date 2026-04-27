import { test, expect } from './fixtures';

test.describe('UJ-3: Catalog Management', () => {
  test('displays catalog table with items', async ({ page }) => {
    await page.goto('/admin/catalog');
    await expect(page.getByText('Catalog Management')).toBeVisible();

    // Table headers
    await expect(page.getByText('Name', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('Category', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('Status', { exact: true }).first()).toBeVisible();

    // Wait for items to load
    await expect(page.getByRole('table')).toBeVisible();
  });

  test('add new item via modal', async ({ page }) => {
    await page.goto('/admin/catalog');
    await expect(page.getByText('Catalog Management')).toBeVisible();

    // Click Add Item
    await page.getByRole('button', { name: /add item/i }).click();

    // Modal should appear
    await expect(page.getByRole('heading', { name: 'Add Item' })).toBeVisible();

    // Fill form ΓÇö scope to the dialog
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Name').fill('E2E Test Item');
    await dialog.getByLabel('Description').fill('Created by E2E test');

    // Submit
    await dialog.getByRole('button', { name: /create item/i }).click();

    // Toast confirms
    await expect(page.getByText('Item Created')).toBeVisible({ timeout: 10000 });
  });

  test('toggle item active/inactive', async ({ page }) => {
    await page.goto('/admin/catalog');

    // Wait for items to load
    await expect(page.getByRole('table')).toBeVisible();
    await expect(page.getByText('Active').first()).toBeVisible({ timeout: 5000 });

    // Click the first toggle button (Deactivate)
    const toggleButtons = page.getByRole('button', { name: /deactivate/i });
    if (await toggleButtons.count() > 0) {
      await toggleButtons.first().click();
      // Toast confirms
      await expect(page.getByText(/Deactivated|Activated/)).toBeVisible({ timeout: 5000 });
    }
  });
});
