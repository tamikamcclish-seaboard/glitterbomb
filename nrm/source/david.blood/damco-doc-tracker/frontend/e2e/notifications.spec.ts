import { test, expect } from '@playwright/test';
import {
  mockAuthRoutes,
  MOCK_DOCUMENTS,
  MOCK_AGING_NOTIFICATION,
  MOCK_NO_AGING,
} from './helpers/fixtures';

test.describe('Notifications (UJ-5)', () => {
  test.beforeEach(async ({ page }) => {
    await mockAuthRoutes(page);

    await page.route('**/api/documents**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_DOCUMENTS),
      });
    });
  });

  test('should show notification banner when aging documents exist', async ({ page }) => {
    await page.route('**/api/notifications/aging', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_AGING_NOTIFICATION),
      });
    });

    await page.goto('/');

    // Banner should appear with count
    const banner = page.getByRole('alert');
    await expect(banner).toBeVisible();
    await expect(banner).toContainText('2');
    await expect(banner).toContainText('awaiting response past threshold');
  });

  test('should not show notification banner when no aging documents', async ({ page }) => {
    await page.route('**/api/notifications/aging', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_NO_AGING),
      });
    });

    await page.goto('/');

    await expect(page.getByRole('heading', { name: 'Documents' })).toBeVisible();
    await expect(page.getByRole('alert')).not.toBeVisible();
  });

  test('should dismiss notification banner when Dismiss is clicked', async ({ page }) => {
    await page.route('**/api/notifications/aging', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_AGING_NOTIFICATION),
      });
    });

    await page.goto('/');

    await expect(page.getByRole('alert')).toBeVisible();

    await page.getByRole('button', { name: /dismiss/i }).click();

    await expect(page.getByRole('alert')).not.toBeVisible();
  });

  test('should have View button in notification banner', async ({ page }) => {
    await page.route('**/api/notifications/aging', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_AGING_NOTIFICATION),
      });
    });

    await page.goto('/');

    const viewBtn = page.getByRole('alert').getByRole('button', { name: /view/i });
    await expect(viewBtn).toBeVisible();
  });
});
