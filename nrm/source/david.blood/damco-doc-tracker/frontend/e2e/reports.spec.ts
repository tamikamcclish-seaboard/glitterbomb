import { test, expect } from '@playwright/test';
import {
  mockAuthRoutes,
  MOCK_REPORT_METRICS,
} from './helpers/fixtures';

test.describe('Reports (UJ-6)', () => {
  test.beforeEach(async ({ page }) => {
    await mockAuthRoutes(page);

    await page.route('**/api/reports/metrics', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_REPORT_METRICS),
      });
    });
  });

  test('should navigate to Reports tab and show report heading', async ({ page }) => {
    await page.goto('/');

    // Also mock documents for the dashboard
    await page.route('**/api/documents**', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
    });
    await page.route('**/api/notifications/aging', async (route) => {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ agingCount: 0, thresholdDays: 2, agingDocuments: [] }) });
    });

    // Click Reports tab
    await page.getByRole('tab', { name: /reports/i }).click();

    await expect(page).toHaveURL(/\/reports/);
    await expect(page.getByRole('heading', { name: 'Reports' })).toBeVisible();
  });

  test('should display three metric cards', async ({ page }) => {
    await page.goto('/reports');

    await expect(page.getByText('Avg Response Time')).toBeVisible();
    await expect(page.getByText('3 days')).toBeVisible();

    await expect(page.getByText('Total Documents')).toBeVisible();
    await expect(page.getByText('12')).toBeVisible();

    await expect(page.getByText('Aging Documents').first()).toBeVisible();
    // agingDocumentCount = 2
    await expect(page.getByText('2').first()).toBeVisible();
  });

  test('should display status breakdown section', async ({ page }) => {
    await page.goto('/reports');

    const breakdown = page.locator('text=Status Breakdown').locator('..');
    await expect(page.getByText('Status Breakdown')).toBeVisible();

    // All 5 statuses in breakdown — use aria-label on the progress bars (anchored with ^)
    await expect(page.getByLabel(/^Received: \d+ documents/)).toBeVisible();
    await expect(page.getByLabel(/^Under Review: \d+ documents/)).toBeVisible();
    await expect(page.getByLabel(/^Feedback Sent: \d+ documents/)).toBeVisible();
    await expect(page.getByLabel(/^Response Received: \d+ documents/)).toBeVisible();
    await expect(page.getByLabel(/^Closed: \d+ documents/)).toBeVisible();
  });

  test('should display aging documents table', async ({ page }) => {
    await page.goto('/reports');

    await expect(page.getByRole('heading', { name: /aging documents/i })).toBeVisible();

    // Aging document names in the table
    await expect(page.getByRole('cell', { name: 'API Requirements' })).toBeVisible();
    await expect(page.getByRole('cell', { name: 'Test Plan Q2' })).toBeVisible();

    // Days aging shown as numeric values in table cells
    await expect(page.getByRole('cell', { name: '5' })).toBeVisible();
    await expect(page.getByRole('cell', { name: '3' })).toBeVisible();
  });

  test('should show Reports tab as active on /reports', async ({ page }) => {
    await page.goto('/reports');

    const reportsTab = page.getByRole('tab', { name: /reports/i });
    await expect(reportsTab).toHaveAttribute('aria-selected', 'true');
  });
});
