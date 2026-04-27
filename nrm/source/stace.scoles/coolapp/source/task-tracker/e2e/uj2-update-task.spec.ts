import { test, expect } from '@playwright/test';

/**
 * UJ2 — Update and Reassign a Task
 *
 * SPEC refs: F3, F11
 * Validates: editing title, description, priority, due date, assignee via detail modal.
 *
 * Requires running stack (SWA CLI + backend + MySQL + Entra ID auth).
 */

test.describe('UJ2 — Update and Reassign a Task', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('Total')).toBeVisible();
  });

  /**
   * Helper: creates a task so each test is independent.
   */
  async function createTask(page: import('@playwright/test').Page, title: string) {
    await page.getByRole('button', { name: 'Create new task' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByLabel('Title').fill(title);
    await page.getByRole('button', { name: 'Create' }).click();
    await expect(page.getByRole('dialog')).not.toBeVisible();
    await expect(page.getByText(title)).toBeVisible();
  }

  test('should open the detail modal when clicking a task card', async ({ page }) => {
    await createTask(page, 'UJ2 Click Test');

    // Click the task card
    await page.getByText('UJ2 Click Test').click();

    // Verify edit dialog opens
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Edit Task' })).toBeVisible();
    await expect(page.getByLabel('Title')).toHaveValue('UJ2 Click Test');
  });

  test('should update task title and description', async ({ page }) => {
    await createTask(page, 'UJ2 Update Title');

    // Open detail modal
    await page.getByText('UJ2 Update Title').click();
    await expect(page.getByRole('dialog')).toBeVisible();

    // Change title
    await page.getByLabel('Title').clear();
    await page.getByLabel('Title').fill('UJ2 Updated Title');

    // Add description
    await page.getByLabel('Description').fill('Updated description via E2E test');

    // Save
    await page.getByRole('button', { name: /Save Changes/i }).click();

    // Dialog closes
    await expect(page.getByRole('dialog')).not.toBeVisible();

    // Verify success toast
    await expect(page.getByText('Task updated')).toBeVisible();

    // Verify updated title appears in the task list
    await expect(page.getByText('UJ2 Updated Title')).toBeVisible();
    await expect(page.getByText('UJ2 Update Title')).not.toBeVisible();
  });

  test('should reassign a task to another user', async ({ page }) => {
    await createTask(page, 'UJ2 Reassign Test');

    // Open detail modal
    await page.getByText('UJ2 Reassign Test').click();
    await expect(page.getByRole('dialog')).toBeVisible();

    // Change assignee
    await page.getByLabel('Assignee').click();
    await page.getByRole('option', { name: 'Bob Smith' }).click();

    // Save
    await page.getByRole('button', { name: /Save Changes/i }).click();
    await expect(page.getByRole('dialog')).not.toBeVisible();
    await expect(page.getByText('Task updated')).toBeVisible();

    // Re-open to verify assignee was saved
    await page.getByText('UJ2 Reassign Test').click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.getByLabel('Assignee')).toHaveText('Bob Smith');
  });

  test('should update priority and due date', async ({ page }) => {
    await createTask(page, 'UJ2 Priority Date');

    // Open detail modal
    await page.getByText('UJ2 Priority Date').click();
    await expect(page.getByRole('dialog')).toBeVisible();

    // Change priority to High
    await page.getByLabel('Priority').click();
    await page.getByRole('option', { name: 'High' }).click();

    // Set due date
    const nextWeek = new Date();
    nextWeek.setDate(nextWeek.getDate() + 7);
    const dueDate = nextWeek.toISOString().split('T')[0];
    await page.getByLabel('Due Date').fill(dueDate);

    // Save
    await page.getByRole('button', { name: /Save Changes/i }).click();
    await expect(page.getByRole('dialog')).not.toBeVisible();
    await expect(page.getByText('Task updated')).toBeVisible();

    // Verify by re-opening
    await page.getByText('UJ2 Priority Date').click();
    await expect(page.getByLabel('Priority')).toHaveText('High');
    await expect(page.getByLabel('Due Date')).toHaveValue(dueDate);
  });

  test('should not save changes when Cancel is clicked', async ({ page }) => {
    await createTask(page, 'UJ2 Cancel Edit');

    await page.getByText('UJ2 Cancel Edit').click();
    await expect(page.getByRole('dialog')).toBeVisible();

    // Change title but cancel
    await page.getByLabel('Title').clear();
    await page.getByLabel('Title').fill('This Should Not Save');
    await page.getByRole('button', { name: 'Cancel' }).click();

    // Verify original title still shows
    await expect(page.getByText('UJ2 Cancel Edit')).toBeVisible();
    await expect(page.getByText('This Should Not Save')).not.toBeVisible();
  });
});
