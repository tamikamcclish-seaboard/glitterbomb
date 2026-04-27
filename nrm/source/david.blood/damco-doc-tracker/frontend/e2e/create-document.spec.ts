import { test, expect } from '@playwright/test';
import {
  mockAuthRoutes,
  MOCK_DOCUMENTS,
  MOCK_NO_AGING,
} from './helpers/fixtures';

test.describe('Create Document (UJ-1)', () => {
  test.beforeEach(async ({ page }) => {
    await mockAuthRoutes(page);

    await page.route('**/api/notifications/aging', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_NO_AGING),
      });
    });
  });

  test('should open Add Document modal, fill form, save, and see new doc in list', async ({ page }) => {
    let createCalled = false;
    const updatedDocs = [
      ...MOCK_DOCUMENTS,
      {
        id: 10,
        name: 'New Test Document',
        documentType: 'Test Plan',
        currentStatus: 'Received',
        updatedAt: '2026-04-08T12:00:00Z',
      },
    ];

    // First load: return original docs
    let callCount = 0;
    await page.route('**/api/documents', async (route) => {
      if (route.request().method() === 'POST') {
        createCalled = true;
        await route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify({
            id: 10,
            name: 'New Test Document',
            documentType: 'Test Plan',
            currentStatus: 'Received',
            updatedAt: '2026-04-08T12:00:00Z',
          }),
        });
      } else {
        callCount++;
        const docs = callCount <= 1 ? MOCK_DOCUMENTS : updatedDocs;
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(docs),
        });
      }
    });

    await page.route('**/api/documents?*', async (route) => {
      callCount++;
      const docs = callCount <= 1 ? MOCK_DOCUMENTS : updatedDocs;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(docs),
      });
    });

    await page.goto('/');

    // Click Add Document button
    await page.getByRole('button', { name: /add document/i }).click();

    // Modal should appear
    await expect(page.getByText('Add New Document')).toBeVisible();

    // Save button should be disabled initially (required fields empty)
    await expect(page.getByRole('button', { name: /save document/i })).toBeDisabled();

    // Fill name field
    await page.getByLabel(/document name/i).fill('New Test Document');

    // Select document type
    await page.getByLabel(/document type/i).click();
    await page.getByRole('option', { name: 'Test Plan' }).click();

    // Fill date received
    await page.getByLabel(/date received/i).fill('2026-04-08');

    // Save button should now be enabled
    await expect(page.getByRole('button', { name: /save document/i })).toBeEnabled();

    // Click Save
    await page.getByRole('button', { name: /save document/i }).click();

    // Modal should close
    await expect(page.getByText('Add New Document')).not.toBeVisible();

    // New document should appear in the list after refetch
    await expect(page.getByText('New Test Document')).toBeVisible();

    // Verify POST was called
    expect(createCalled).toBe(true);
  });

  test('should close modal on Cancel without saving', async ({ page }) => {
    await page.route('**/api/documents**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_DOCUMENTS),
      });
    });

    await page.goto('/');
    await page.getByRole('button', { name: /add document/i }).click();
    await expect(page.getByText('Add New Document')).toBeVisible();

    await page.getByRole('button', { name: /cancel/i }).click();
    await expect(page.getByText('Add New Document')).not.toBeVisible();
  });
});
