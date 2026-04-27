import { test, expect } from '@playwright/test';

test.describe('Load Example', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
  });

  test('should populate form fields and show a reasonable estimate', async ({ page }) => {
    // Click Load Example button
    await page.getByRole('button', { name: 'Load Example' }).click();

    // Assert form fields are populated — Project Name should not be empty
    const projectNameInput = page.getByRole('textbox', { name: /Project Name/ });
    await expect(projectNameInput).not.toHaveValue('');

    // Assert total hours is in a reasonable range
    const grandTotalRow = page.getByText(/Grand Total/).locator('..');
    const totalText = grandTotalRow.getByText(/\d+\.\d+h/);
    await expect(totalText).toBeVisible();

    const totalContent = await totalText.textContent();
    const hours = parseFloat(totalContent!.replace('h', ''));
    expect(hours).toBeGreaterThan(0);
    expect(hours).toBeLessThan(5000);
  });
});
