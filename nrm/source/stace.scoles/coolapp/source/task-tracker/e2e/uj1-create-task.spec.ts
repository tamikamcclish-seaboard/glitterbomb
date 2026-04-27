import { test, expect } from '@playwright/test';

/**
 * UJ1 — Create a New Task
 *
 * SPEC refs: F1, F5, F8, F10, F15
 * Validates: task creation form, required title, defaults, dashboard refresh, summary count update.
 *
 * Requires running stack (SWA CLI + backend + MySQL + Entra ID auth).
 */

test.describe('UJ1 — Create a New Task', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    // Wait for dashboard to be ready (summary cards rendered)
    await expect(page.getByText('Total')).toBeVisible();
  });

  test('should open the create task modal via the FAB button', async ({ page }) => {
    // Click the "Create new task" floating action button
    await page.getByRole('button', { name: 'Create new task' }).click();

    // Verify the create dialog appears
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Create New Task' })).toBeVisible();
  });

  test('should require a title before creating', async ({ page }) => {
    await page.getByRole('button', { name: 'Create new task' }).click();

    // Try to submit without a title
    await page.getByRole('button', { name: 'Create' }).click();

    // Verify validation error
    await expect(page.getByText('Title is required')).toBeVisible();
  });

  test('should create a task with all fields and verify it appears on the dashboard', async ({ page }) => {
    // Capture current total count from summary cards
    const totalCard = page.locator('text=Total').locator('..');
    const initialTotalText = await totalCard.textContent();
    const initialTotal = parseInt(initialTotalText?.match(/\d+/)?.[0] ?? '0', 10);

    // Open create modal
    await page.getByRole('button', { name: 'Create new task' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();

    // Fill in title
    await page.getByLabel('Title').fill('E2E Test Task');

    // Fill in description
    await page.getByLabel('Description').fill('Created by Playwright E2E test');

    // Select priority "High" — click the Priority dropdown and pick "High"
    await page.getByLabel('Priority').click();
    await page.getByRole('option', { name: 'High' }).click();

    // Fill in due date (tomorrow)
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const dueDate = tomorrow.toISOString().split('T')[0]; // YYYY-MM-DD
    await page.getByLabel('Due Date').fill(dueDate);

    // Select assignee
    await page.getByLabel('Assignee').click();
    await page.getByRole('option', { name: 'Alice Johnson' }).click();

    // Submit
    await page.getByRole('button', { name: 'Create' }).click();

    // Dialog should close
    await expect(page.getByRole('dialog')).not.toBeVisible();

    // Verify success toast
    await expect(page.getByText('Task created')).toBeVisible();

    // Verify the new task appears in the task list
    await expect(page.getByText('E2E Test Task')).toBeVisible();

    // Verify summary count incremented
    await expect(totalCard).toContainText(String(initialTotal + 1));
  });

  test('should default priority to Medium and status to To Do', async ({ page }) => {
    // Open create modal
    await page.getByRole('button', { name: 'Create new task' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();

    // Verify priority default is "Medium"
    await expect(page.getByLabel('Priority')).toHaveText('Medium');

    // Fill required title and create
    await page.getByLabel('Title').fill('Default Priority Task');
    await page.getByRole('button', { name: 'Create' }).click();

    // Dialog closes
    await expect(page.getByRole('dialog')).not.toBeVisible();

    // Click the new task to open detail and verify status
    await page.getByText('Default Priority Task').click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.getByText('Status: To Do')).toBeVisible();
  });

  test('should cancel task creation without saving', async ({ page }) => {
    await page.getByRole('button', { name: 'Create new task' }).click();
    await page.getByLabel('Title').fill('Cancelled Task');

    // Click Cancel
    await page.getByRole('button', { name: 'Cancel' }).click();

    // Dialog should close and task should NOT appear
    await expect(page.getByRole('dialog')).not.toBeVisible();
    await expect(page.getByText('Cancelled Task')).not.toBeVisible();
  });
});
