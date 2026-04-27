import { test, expect } from '@playwright/test';
import {
  mockAuthRoutes,
  MOCK_DOCUMENT_DETAIL,
} from './helpers/fixtures';

test.describe('Update Status (UJ-2)', () => {
  test.beforeEach(async ({ page }) => {
    await mockAuthRoutes(page);
  });

  test('should display Update Status button and advance status on confirm', async ({ page }) => {
    let statusUpdateCalled = false;

    // Detail with "Under Review" status (initial)
    const advancedDetail = {
      ...MOCK_DOCUMENT_DETAIL,
      currentStatus: 'Feedback Sent',
      statusHistory: [
        ...MOCK_DOCUMENT_DETAIL.statusHistory,
        { id: 3, status: 'Feedback Sent', changedBy: 'Test Manager', changedAt: '2026-04-08T12:00:00Z', comment: null },
      ],
    };

    let fetchCount = 0;
    await page.route('**/api/documents/1', async (route) => {
      if (route.request().method() === 'PUT') {
        statusUpdateCalled = true;
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({}) });
      } else {
        fetchCount++;
        const detail = fetchCount <= 1 ? MOCK_DOCUMENT_DETAIL : advancedDetail;
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(detail),
        });
      }
    });

    await page.route('**/api/documents/1/status', async (route) => {
      statusUpdateCalled = true;
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({}) });
    });

    await page.goto('/documents/1');

    // Document name visible
    await expect(page.getByRole('heading', { name: 'Security Policy v2' })).toBeVisible();

    // Update Status button should be visible for manager
    const updateBtn = page.getByRole('button', { name: /update status/i });
    await expect(updateBtn).toBeVisible();

    // Click Update Status
    await updateBtn.click();

    // Confirm dialog should appear
    await expect(page.getByText(/advance this document to the next status/i)).toBeVisible();

    // Click Confirm
    await page.getByRole('button', { name: /confirm/i }).click();

    // After refetch, the timeline should show the advanced status
    await expect(page.getByText('Feedback Sent').first()).toBeVisible();

    expect(statusUpdateCalled).toBe(true);
  });

  test('should not show Update Status button for Closed documents', async ({ page }) => {
    const closedDoc = {
      ...MOCK_DOCUMENT_DETAIL,
      currentStatus: 'Closed',
      statusHistory: [
        ...MOCK_DOCUMENT_DETAIL.statusHistory,
        { id: 3, status: 'Feedback Sent', changedBy: 'Test Manager', changedAt: '2026-04-06T10:00:00Z', comment: null },
        { id: 4, status: 'Response Received', changedBy: 'Test Manager', changedAt: '2026-04-07T10:00:00Z', comment: null },
        { id: 5, status: 'Closed', changedBy: 'Test Manager', changedAt: '2026-04-08T10:00:00Z', comment: null },
      ],
    };

    await page.route('**/api/documents/1', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(closedDoc),
      });
    });

    await page.goto('/documents/1');

    await expect(page.getByRole('heading', { name: 'Security Policy v2' })).toBeVisible();
    await expect(page.getByRole('button', { name: /update status/i })).not.toBeVisible();
  });

  test('should close confirm dialog on Cancel', async ({ page }) => {
    await page.route('**/api/documents/1', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_DOCUMENT_DETAIL),
      });
    });

    await page.goto('/documents/1');

    await page.getByRole('button', { name: /update status/i }).click();
    await expect(page.getByText(/advance this document to the next status/i)).toBeVisible();

    await page.getByRole('button', { name: /cancel/i }).click();
    await expect(page.getByText(/advance this document to the next status/i)).not.toBeVisible();
  });
});
