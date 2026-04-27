import { test, expect } from '@playwright/test';

test.describe('UJ-1 — Complete Estimate', () => {
  test.beforeEach(async ({ page }) => {
    // Clear localStorage to ensure clean state
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
  });

  test('should display non-zero total hours and a date range after filling the form', async ({ page }) => {
    // Fill in project name
    const projectNameInput = page.getByRole('textbox', { name: /Project Name/ });
    await projectNameInput.fill('Test Project');
    await expect(projectNameInput).toHaveValue('Test Project');

    // Change complexity in Scope section to a non-default value
    const complexitySelect = page.getByRole('combobox', { name: /Project Complexity/ });
    await complexitySelect.selectOption('complex');

    // Change screens to a non-zero value
    const screensSelect = page.getByRole('combobox', { name: /Number of Screens/ });
    await screensSelect.selectOption('medium');

    // Assert the estimate panel shows a non-zero total hours
    const grandTotal = page.getByText(/Grand Total/).locator('..');
    await expect(grandTotal).toBeVisible();

    const totalText = grandTotal.getByText(/\d+\.\d+h/);
    await expect(totalText).toBeVisible();

    // Verify total is non-zero
    const totalContent = await totalText.textContent();
    const hours = parseFloat(totalContent!.replace('h', ''));
    expect(hours).toBeGreaterThan(0);

    // Assert a date range is displayed
    const dateRange = page.getByText(/Start:.*→.*End:/);
    await expect(dateRange).toBeVisible();
  });
});
