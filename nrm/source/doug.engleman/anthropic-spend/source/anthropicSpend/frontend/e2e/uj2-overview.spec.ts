// Verifies: SPEC.md UJ2 — Overview page renders after authenticating via demo mode
import { test, expect } from '@playwright/test';

test('overview page renders after demo mode', async ({ page }) => {
  await page.goto('/');

  // Enter demo mode
  await page.getByRole('button', { name: /use demo mode/i }).click();

  // Wait for dashboard — tab nav or overview button should be visible
  await expect(
    page.getByRole('tab', { name: /overview/i })
      .or(page.getByRole('button', { name: /overview/i }))
  ).toBeVisible({ timeout: 5000 });

  // Summary cards rendered (overview data loaded)
  await expect(
    page.getByText(/total \(selected period\)/i)
      .or(page.getByText(/month to date/i))
  ).toBeVisible({ timeout: 8000 });
});
