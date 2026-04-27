import { test, expect } from '@playwright/test';

test.describe('Reset', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
  });

  test('should clear the form after confirming reset', async ({ page }) => {
    // Load example to populate the form
    await page.getByRole('button', { name: 'Load Example' }).click();

    // Assert the Project Name field is populated
    const projectNameInput = page.getByRole('textbox', { name: /Project Name/ });
    await expect(projectNameInput).not.toHaveValue('');

    // Click the Reset button
    await page.getByRole('button', { name: 'Reset' }).click();

    // Confirm dialog appears — find the dialog and click Yes
    const confirmDialog = page.getByRole('dialog');
    await expect(confirmDialog).toBeVisible();
    await expect(confirmDialog.getByText('Reset all fields? This cannot be undone.')).toBeVisible();

    // Click the Yes button to confirm
    await confirmDialog.getByRole('button', { name: 'Yes' }).click();

    // Assert the Project Name field is now empty
    await expect(projectNameInput).toHaveValue('');
  });
});
