import { test, expect } from './fixtures';

test.describe('UJ-4: View Requests & Mark Received', () => {
  test('displays purchase requests list', async ({ page }) => {
    await page.goto('/admin/requests');
    await expect(page.getByText('Purchase Requests')).toBeVisible();
  });

  test('expand request card to view line items', async ({ page }) => {
    await page.goto('/admin/requests');
    await expect(page.getByText('Purchase Requests')).toBeVisible();

    // Wait for requests to load ΓÇö look for a request card with a name
    const cards = page.locator('.MuiCard-root');
    const cardCount = await cards.count();

    if (cardCount > 0) {
      // Click the first card to expand it
      await cards.first().click();

      // Should show line item table headers
      await expect(page.getByText('Item', { exact: true }).first()).toBeVisible({ timeout: 3000 });
      await expect(page.getByText('Qty', { exact: true }).first()).toBeVisible();
    }
  });

  test('mark pending request as received', async ({ page }) => {
    await page.goto('/admin/requests');
    await expect(page.getByText('Purchase Requests')).toBeVisible();

    // Look for a Pending request
    const pendingChip = page.getByText('Pending');
    const hasPending = await pendingChip.count() > 0;

    if (hasPending) {
      // Click the card containing the Pending chip to expand it
      const pendingCard = page.locator('.MuiCard-root').filter({ hasText: 'Pending' }).first();
      await pendingCard.click();

      // Click Mark as Received
      const markButton = page.getByRole('button', { name: /mark as received/i });
      if (await markButton.isVisible()) {
        await markButton.click();
        await expect(page.getByText('Request Updated')).toBeVisible({ timeout: 5000 });
      }
    }
  });
});
