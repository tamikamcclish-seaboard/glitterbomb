import { test, expect } from '@playwright/test';

/**
 * UJ3 — Status Workflow (Move a Task Through the Workflow)
 *
 * SPEC refs: F5, F6, F7
 * Validates all 4 allowed status transitions and verifies no illegal transitions.
 *
 * Status buttons from TaskDetailModal:
 *   - "To Do" shows:        "Start Working"       → In Progress
 *   - "In Progress" shows:  "Complete"             → Done
 *                            "Revert to To Do"     → To Do
 *   - "Done" shows:         "Reopen"               → In Progress
 *
 * Requires running stack (SWA CLI + backend + MySQL + Entra ID auth).
 */

test.describe('UJ3 — Status Workflow', () => {
  let taskTitle: string;

  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('Total')).toBeVisible();

    // Create a unique task for each test
    taskTitle = `UJ3 Status ${Date.now()}`;
    await page.getByRole('button', { name: 'Create new task' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByLabel('Title').fill(taskTitle);
    await page.getByRole('button', { name: 'Create' }).click();
    await expect(page.getByRole('dialog')).not.toBeVisible();
    await expect(page.getByText(taskTitle)).toBeVisible();
  });

  test('should start as To Do and transition To Do → In Progress', async ({ page }) => {
    // Open task detail
    await page.getByText(taskTitle).click();
    await expect(page.getByRole('dialog')).toBeVisible();

    // Verify initial status
    await expect(page.getByText('Status: To Do')).toBeVisible();

    // Only "Start Working" button should be available
    await expect(page.getByRole('button', { name: 'Start Working' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Complete' })).not.toBeVisible();
    await expect(page.getByRole('button', { name: 'Reopen' })).not.toBeVisible();

    // Transition: To Do → In Progress
    await page.getByRole('button', { name: 'Start Working' }).click();

    // Dialog closes, toast confirms
    await expect(page.getByRole('dialog')).not.toBeVisible();
    await expect(page.getByText('Status changed to In Progress')).toBeVisible();
  });

  test('should transition In Progress → Done', async ({ page }) => {
    // Move to In Progress first
    await page.getByText(taskTitle).click();
    await page.getByRole('button', { name: 'Start Working' }).click();
    await expect(page.getByRole('dialog')).not.toBeVisible();

    // Re-open and transition to Done
    await page.getByText(taskTitle).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.getByText('Status: In Progress')).toBeVisible();

    // "Complete" and "Revert to To Do" should be visible
    await expect(page.getByRole('button', { name: 'Complete' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Revert to To Do' })).toBeVisible();

    await page.getByRole('button', { name: 'Complete' }).click();
    await expect(page.getByRole('dialog')).not.toBeVisible();
    await expect(page.getByText('Status changed to Done')).toBeVisible();
  });

  test('should transition Done → In Progress (Reopen)', async ({ page }) => {
    // Move to In Progress, then to Done
    await page.getByText(taskTitle).click();
    await page.getByRole('button', { name: 'Start Working' }).click();
    await expect(page.getByRole('dialog')).not.toBeVisible();

    await page.getByText(taskTitle).click();
    await page.getByRole('button', { name: 'Complete' }).click();
    await expect(page.getByRole('dialog')).not.toBeVisible();

    // Reopen: Done → In Progress
    await page.getByText(taskTitle).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.getByText('Status: Done')).toBeVisible();

    // Only "Reopen" button should be visible
    await expect(page.getByRole('button', { name: 'Reopen' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Start Working' })).not.toBeVisible();
    await expect(page.getByRole('button', { name: 'Complete' })).not.toBeVisible();

    await page.getByRole('button', { name: 'Reopen' }).click();
    await expect(page.getByRole('dialog')).not.toBeVisible();
    await expect(page.getByText('Status changed to In Progress')).toBeVisible();
  });

  test('should transition In Progress → To Do (Revert)', async ({ page }) => {
    // Move to In Progress first
    await page.getByText(taskTitle).click();
    await page.getByRole('button', { name: 'Start Working' }).click();
    await expect(page.getByRole('dialog')).not.toBeVisible();

    // Revert: In Progress → To Do
    await page.getByText(taskTitle).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.getByText('Status: In Progress')).toBeVisible();

    await page.getByRole('button', { name: 'Revert to To Do' }).click();
    await expect(page.getByRole('dialog')).not.toBeVisible();
    await expect(page.getByText('Status changed to To Do')).toBeVisible();
  });

  test('should complete the full lifecycle: To Do → In Progress → Done → Reopen → Revert', async ({ page }) => {
    // Step 1: To Do → In Progress
    await page.getByText(taskTitle).click();
    await expect(page.getByText('Status: To Do')).toBeVisible();
    await page.getByRole('button', { name: 'Start Working' }).click();
    await expect(page.getByRole('dialog')).not.toBeVisible();

    // Step 2: In Progress → Done
    await page.getByText(taskTitle).click();
    await expect(page.getByText('Status: In Progress')).toBeVisible();
    await page.getByRole('button', { name: 'Complete' }).click();
    await expect(page.getByRole('dialog')).not.toBeVisible();

    // Step 3: Done → In Progress (Reopen)
    await page.getByText(taskTitle).click();
    await expect(page.getByText('Status: Done')).toBeVisible();
    await page.getByRole('button', { name: 'Reopen' }).click();
    await expect(page.getByRole('dialog')).not.toBeVisible();

    // Step 4: In Progress → To Do (Revert)
    await page.getByText(taskTitle).click();
    await expect(page.getByText('Status: In Progress')).toBeVisible();
    await page.getByRole('button', { name: 'Revert to To Do' }).click();
    await expect(page.getByRole('dialog')).not.toBeVisible();

    // Verify final state is back to "To Do"
    await page.getByText(taskTitle).click();
    await expect(page.getByText('Status: To Do')).toBeVisible();
  });
});
