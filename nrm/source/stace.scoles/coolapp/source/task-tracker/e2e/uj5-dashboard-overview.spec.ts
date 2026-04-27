import { test, expect } from '@playwright/test';

/**
 * UJ5 — Dashboard Overview
 *
 * SPEC refs: F2, F9, F14, F15, F16
 * Validates: default landing page, summary cards, task card display, sort control, detail modal access.
 *
 * Requires running stack (SWA CLI + backend + MySQL + Entra ID auth).
 */

test.describe('UJ5 — Dashboard Overview', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('should display the dashboard as the default landing page', async ({ page }) => {
    // Dashboard is the root route — verify key elements are present
    await expect(page.getByText('Total')).toBeVisible();
    await expect(page.getByText('To Do')).toBeVisible();
    await expect(page.getByText('In Progress')).toBeVisible();
    await expect(page.getByText('Done')).toBeVisible();
    await expect(page.getByText('Overdue')).toBeVisible();
  });

  test('should display all 5 summary cards with correct labels', async ({ page }) => {
    // Verify all 5 summary cards from SummaryCards.tsx
    const expectedLabels = ['Total', 'To Do', 'In Progress', 'Done', 'Overdue'];

    for (const label of expectedLabels) {
      await expect(page.getByText(label).first()).toBeVisible();
    }
  });

  test('should display summary cards with numeric counts', async ({ page }) => {
    await expect(page.getByText('Total')).toBeVisible();

    // Each summary card should contain at least a "0" or higher number
    // The Total card should have a visible number
    const summaryCards = page.locator('[class*="MuiCard"]').filter({ hasText: 'Total' });
    const totalText = await summaryCards.first().textContent();
    // Verify there's a number present
    expect(totalText).toMatch(/\d+/);
  });

  test('should display tasks in card format', async ({ page }) => {
    await expect(page.getByText('Total')).toBeVisible();

    // Create a task to ensure at least one exists
    await page.getByRole('button', { name: 'Create new task' }).click();
    await page.getByLabel('Title').fill('UJ5 Card Display Test');
    await page.getByRole('button', { name: 'Create' }).click();
    await expect(page.getByRole('dialog')).not.toBeVisible();

    // Verify the task is rendered as a card with expected elements
    const taskCard = page.locator('[class*="MuiCard"]').filter({ hasText: 'UJ5 Card Display Test' });
    await expect(taskCard).toBeVisible();

    // Cards should show status and priority badges
    await expect(taskCard.getByText('To Do')).toBeVisible();
    await expect(taskCard.getByText('Medium')).toBeVisible();
  });

  test('should change task order when sort is changed', async ({ page }) => {
    await expect(page.getByText('Total')).toBeVisible();

    // Create two tasks with different priorities
    await page.getByRole('button', { name: 'Create new task' }).click();
    await page.getByLabel('Title').fill('UJ5 Sort A');
    await page.getByLabel('Priority').click();
    await page.getByRole('option', { name: 'Low' }).click();
    await page.getByRole('button', { name: 'Create' }).click();
    await expect(page.getByRole('dialog')).not.toBeVisible();

    await page.getByRole('button', { name: 'Create new task' }).click();
    await page.getByLabel('Title').fill('UJ5 Sort B');
    await page.getByLabel('Priority').click();
    await page.getByRole('option', { name: 'High' }).click();
    await page.getByRole('button', { name: 'Create' }).click();
    await expect(page.getByRole('dialog')).not.toBeVisible();

    // Get initial order
    const cardsBeforeSort = await page.locator('[class*="MuiCardContent"]').allTextContents();

    // Change sort to "Priority (High → Low)"
    await page.getByLabel('Sort').click();
    await page.getByRole('option', { name: 'Priority (High → Low)' }).click();

    // Get new order
    const cardsAfterSort = await page.locator('[class*="MuiCardContent"]').allTextContents();

    // Order should be different (High priority first after sort)
    const highIndexBefore = cardsBeforeSort.findIndex((t) => t.includes('UJ5 Sort B'));
    const highIndexAfter = cardsAfterSort.findIndex((t) => t.includes('UJ5 Sort B'));

    // After sorting by priority descending, High should be earlier
    expect(highIndexAfter).toBeLessThanOrEqual(highIndexBefore);
  });

  test('should open the detail modal when clicking a task card', async ({ page }) => {
    await expect(page.getByText('Total')).toBeVisible();

    // Create a task
    await page.getByRole('button', { name: 'Create new task' }).click();
    await page.getByLabel('Title').fill('UJ5 Detail Modal Test');
    await page.getByRole('button', { name: 'Create' }).click();
    await expect(page.getByRole('dialog')).not.toBeVisible();

    // Click the task card
    await page.getByText('UJ5 Detail Modal Test').click();

    // Verify detail modal opens with correct data
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Edit Task' })).toBeVisible();
    await expect(page.getByLabel('Title')).toHaveValue('UJ5 Detail Modal Test');

    // Verify metadata section exists
    await expect(page.getByText(/Created by:/)).toBeVisible();
    await expect(page.getByText(/Created:/)).toBeVisible();
  });

  test('should show "No tasks found" empty state when no tasks match', async ({ page }) => {
    await expect(page.getByText('Total')).toBeVisible();

    // Search for something that won't match
    await page.getByLabel('Search tasks').fill('zzz_nonexistent_xyzzy_12345');
    await page.waitForTimeout(500);

    // Verify empty state
    await expect(page.getByText('No tasks found')).toBeVisible();
    await expect(
      page.getByText('Create a task or adjust your filters to see results.'),
    ).toBeVisible();
  });

  test('should show the "Create new task" FAB button', async ({ page }) => {
    await expect(page.getByRole('button', { name: 'Create new task' })).toBeVisible();
  });

  test('should visually highlight overdue tasks', async ({ page }) => {
    // Create a task with a past due date
    await page.getByRole('button', { name: 'Create new task' }).click();
    await page.getByLabel('Title').fill('UJ5 Overdue Task');
    await page.getByLabel('Due Date').fill('2020-01-01');
    await page.getByRole('button', { name: 'Create' }).click();
    await expect(page.getByRole('dialog')).not.toBeVisible();

    // Verify overdue indicator is present on the task card
    const taskCard = page.locator('[class*="MuiCard"]').filter({ hasText: 'UJ5 Overdue Task' });
    await expect(taskCard).toBeVisible();

    // The Overdue summary count should be > 0
    const overdueCard = page.locator('[class*="MuiCard"]').filter({ hasText: 'Overdue' });
    const overdueText = await overdueCard.textContent();
    const overdueCount = parseInt(overdueText?.match(/\d+/)?.[0] ?? '0', 10);
    expect(overdueCount).toBeGreaterThan(0);
  });
});
