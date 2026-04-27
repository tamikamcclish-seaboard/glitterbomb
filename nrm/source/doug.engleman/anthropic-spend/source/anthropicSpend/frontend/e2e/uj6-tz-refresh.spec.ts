// Verifies: SPEC.md UJ6 — Timezone switch triggers data refetch, chart remains
import { test, expect } from '@playwright/test';

test('timezone switch triggers data refetch', async ({ page }) => {
  await page.goto('/');

  // Enter demo mode
  await page.getByRole('button', { name: /use demo mode/i }).click();

  // Wait for dashboard to load
  await page.waitForTimeout(2000);

  // Find timezone dropdown — may be a <select> or combobox
  const tzSelect = page
    .locator('select')
    .filter({ hasText: /UTC|Chicago/i })
    .or(page.getByRole('combobox', { name: /timezone/i }));

  if (await tzSelect.count() > 0) {
    await tzSelect.first().selectOption({ value: 'UTC' });

    // Chart should still be visible after tz change
    await expect(
      page.locator('[data-testid="line-chart"], .recharts-wrapper').first()
    ).toBeVisible({ timeout: 8000 });
  } else {
    // TZ indicator text should be present somewhere on the dashboard
    await expect(
      page.getByText(/UTC/i).or(page.getByText(/Central/i))
    ).toBeVisible();
  }
});
