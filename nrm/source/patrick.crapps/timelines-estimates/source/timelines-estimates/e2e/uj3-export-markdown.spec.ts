import { test, expect } from '@playwright/test';

test.describe('UJ-3 — Export Markdown', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
  });

  test('should trigger a download when Export Markdown is clicked', async ({ page }) => {
    // Fill in a project name
    const projectNameInput = page.getByRole('textbox', { name: /Project Name/ });
    await projectNameInput.fill('Export Test Project');

    // Wait for estimate to appear
    const grandTotal = page.getByText(/Grand Total/);
    await expect(grandTotal).toBeVisible();

    // Listen for the download event
    const downloadPromise = page.waitForEvent('download');

    // Click the Export Markdown button
    await page.getByRole('button', { name: 'Export Markdown' }).click();

    // Assert a download was triggered
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toContain('.md');
  });
});
