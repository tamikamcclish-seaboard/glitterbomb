import { test, expect } from '@playwright/test';

/**
 * UJ4 — Filter and Search Tasks
 *
 * SPEC refs: F12, F13, F14
 * Validates: text search (case-insensitive substring), status/priority multi-select filters,
 *            sort control, clear filters reset.
 *
 * Requires running stack (SWA CLI + backend + MySQL + Entra ID auth).
 */

test.describe('UJ4 — Filter and Search Tasks', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('Total')).toBeVisible();
  });

  /**
   * Helper: creates a task with specified attributes for filter testing.
   */
  async function createTask(
    page: import('@playwright/test').Page,
    options: { title: string; priority?: string; assignee?: string },
  ) {
    await page.getByRole('button', { name: 'Create new task' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();

    await page.getByLabel('Title').fill(options.title);

    if (options.priority) {
      await page.getByLabel('Priority').click();
      await page.getByRole('option', { name: options.priority }).click();
    }

    if (options.assignee) {
      await page.getByLabel('Assignee').click();
      await page.getByRole('option', { name: options.assignee }).click();
    }

    await page.getByRole('button', { name: 'Create' }).click();
    await expect(page.getByRole('dialog')).not.toBeVisible();
    await expect(page.getByText(options.title)).toBeVisible();
  }

  test('should filter tasks by text search', async ({ page }) => {
    // Create two tasks with distinct titles
    await createTask(page, { title: 'UJ4 Alpha Searchable' });
    await createTask(page, { title: 'UJ4 Beta Different' });

    // Type in search box — FilterBar has aria-label="Search tasks"
    await page.getByLabel('Search tasks').fill('Alpha');

    // Wait for debounced search (300ms) + response
    await page.waitForTimeout(500);

    // Verify only matching task is shown
    await expect(page.getByText('UJ4 Alpha Searchable')).toBeVisible();
    await expect(page.getByText('UJ4 Beta Different')).not.toBeVisible();
  });

  test('should filter tasks by status', async ({ page }) => {
    // Create a task (defaults to "To Do")
    await createTask(page, { title: 'UJ4 Status Filter Test' });

    // Open the Status filter dropdown
    await page.getByLabel('Status').click();
    await page.getByRole('option', { name: 'Done' }).click();

    // Close the dropdown by pressing Escape
    await page.keyboard.press('Escape');

    // The new task (status "To Do") should NOT be visible with "Done" filter
    await expect(page.getByText('UJ4 Status Filter Test')).not.toBeVisible();
  });

  test('should filter tasks by priority', async ({ page }) => {
    await createTask(page, { title: 'UJ4 High Priority Task', priority: 'High' });
    await createTask(page, { title: 'UJ4 Low Priority Task', priority: 'Low' });

    // Open Priority filter and select "High"
    await page.getByLabel('Priority').click();
    await page.getByRole('option', { name: 'High' }).click();
    await page.keyboard.press('Escape');

    // Wait for filter to apply
    await page.waitForTimeout(300);

    // Verify only High priority task is shown
    await expect(page.getByText('UJ4 High Priority Task')).toBeVisible();
    await expect(page.getByText('UJ4 Low Priority Task')).not.toBeVisible();
  });

  test('should clear all filters and show all tasks', async ({ page }) => {
    await createTask(page, { title: 'UJ4 Clear Filters Task' });

    // Apply a search filter
    await page.getByLabel('Search tasks').fill('nonexistent query xyz');
    await page.waitForTimeout(500);

    // No tasks should match
    await expect(page.getByText('No tasks found')).toBeVisible();

    // Click Clear Filters button
    await page.getByRole('button', { name: /Clear/i }).click();

    // All tasks should be visible again
    await expect(page.getByText('UJ4 Clear Filters Task')).toBeVisible();
    await expect(page.getByText('No tasks found')).not.toBeVisible();
  });

  test('should sort tasks by changing sort control', async ({ page }) => {
    // Create tasks with different priorities to test sorting
    await createTask(page, { title: 'UJ4 Sort Low', priority: 'Low' });
    await createTask(page, { title: 'UJ4 Sort High', priority: 'High' });

    // Change sort to "Priority (High → Low)"
    await page.getByLabel('Sort').click();
    await page.getByRole('option', { name: 'Priority (High → Low)' }).click();

    // Verify the high-priority task appears before the low-priority task
    const taskCards = page.locator('[class*="MuiCard"]');
    const firstCardText = await taskCards.first().textContent();
    expect(firstCardText).toContain('UJ4 Sort High');
  });

  test('should combine search and filter with AND logic', async ({ page }) => {
    await createTask(page, { title: 'UJ4 Combined Alpha', priority: 'High' });
    await createTask(page, { title: 'UJ4 Combined Beta', priority: 'Low' });

    // Filter by priority "High" AND search for "Combined"
    await page.getByLabel('Priority').click();
    await page.getByRole('option', { name: 'High' }).click();
    await page.keyboard.press('Escape');

    await page.getByLabel('Search tasks').fill('Combined');
    await page.waitForTimeout(500);

    // Only the High-priority "Combined" task should show
    await expect(page.getByText('UJ4 Combined Alpha')).toBeVisible();
    await expect(page.getByText('UJ4 Combined Beta')).not.toBeVisible();
  });
});
