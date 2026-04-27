import { test, expect } from '@playwright/test';
import {
  mockAuthRoutes,
  MOCK_DOCUMENTS,
  MOCK_NO_AGING,
} from './helpers/fixtures';

test.describe('Dashboard (UJ-4)', () => {
  test.beforeEach(async ({ page }) => {
    await mockAuthRoutes(page);

    await page.route('**/api/documents?*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_DOCUMENTS),
      });
    });

    await page.route('**/api/documents', async (route) => {
      if (route.request().method() === 'GET') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(MOCK_DOCUMENTS),
        });
      } else {
        await route.continue();
      }
    });

    await page.route('**/api/notifications/aging', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_NO_AGING),
      });
    });
  });

  test('should load dashboard and display document list', async ({ page }) => {
    await page.goto('/');

    // Page title
    await expect(page.getByRole('heading', { name: 'Documents' })).toBeVisible();

    // Table column headers
    await expect(page.getByRole('columnheader', { name: /name/i })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: /type/i })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: /status/i })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: /updated/i })).toBeVisible();

    // Document rows — verify all 3 mock documents render
    await expect(page.getByText('Security Policy v2')).toBeVisible();
    await expect(page.getByText('API Requirements')).toBeVisible();
    await expect(page.getByText('UI Prototype')).toBeVisible();
  });

  test('should show Add Document button for managers', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByRole('button', { name: /add document/i })).toBeVisible();
  });

  test('should display filter dropdowns', async ({ page }) => {
    await page.goto('/');

    // MUI Select uses InputLabel rendered as <label>
    await expect(page.locator('label').filter({ hasText: 'Status' }).first()).toBeVisible();
    await expect(page.locator('label').filter({ hasText: 'Type' }).first()).toBeVisible();
  });

  test('should show document count', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByText(/showing 3 documents/i)).toBeVisible();
  });

  test('should navigate to document detail on row click', async ({ page }) => {
    // Also mock the detail endpoint for navigation
    await page.route('**/api/documents/1', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 1,
          name: 'Security Policy v2',
          documentType: 'Policy',
          dateReceived: '2026-04-01',
          notes: null,
          currentStatus: 'Under Review',
          createdAt: '2026-04-01T08:00:00Z',
          createdBy: 'Test Manager',
          updatedAt: '2026-04-05T10:00:00Z',
          statusHistory: [
            { id: 1, status: 'Received', changedBy: 'Test Manager', changedAt: '2026-04-01T08:00:00Z', comment: null },
          ],
          comments: [],
        }),
      });
    });

    await page.goto('/');
    await page.getByText('Security Policy v2').click();

    await expect(page).toHaveURL(/\/documents\/1/);
  });

  test('should display Dashboard tab as active', async ({ page }) => {
    await page.goto('/');

    const dashboardTab = page.getByRole('tab', { name: /dashboard/i });
    await expect(dashboardTab).toHaveAttribute('aria-selected', 'true');
  });
});
