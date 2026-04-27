import { test, expect } from '@playwright/test';

test.describe('UJ-2 — Adjust Assumptions', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();

    // Load example to have non-zero hours to observe changes
    await page.getByRole('button', { name: 'Load Example' }).click();
  });

  test('should change total hours when AI Acceleration Factor is adjusted', async ({ page }) => {
    // Record the initial total hours
    const grandTotalRow = page.getByText(/Grand Total/).locator('..');
    const totalText = grandTotalRow.getByText(/\d+\.\d+h/);
    await expect(totalText).toBeVisible();
    const initialTotal = await totalText.textContent();

    // The Assumptions section is collapsed by default — click to expand
    const assumptionsButton = page.getByRole('button', { name: /Assumptions/ });
    await assumptionsButton.click();

    // Wait for the section to expand
    await expect(assumptionsButton).toHaveAttribute('aria-expanded', 'true');

    // Find the AI Acceleration Factor slider and change its value
    const aiSlider = page.getByRole('slider', { name: /AI Acceleration Factor/ });
    await expect(aiSlider).toBeVisible();

    // Change the slider value to 0.9 (90%)
    await aiSlider.fill('0.9');

    // Assert the total hours changed
    await expect(async () => {
      const newTotal = await totalText.textContent();
      expect(newTotal).not.toBe(initialTotal);
    }).toPass({ timeout: 3000 });
  });
});
