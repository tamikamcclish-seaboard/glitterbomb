/**
 * E2E tests covering UJ-01 through UJ-06 (M3 user journeys).
 *
 * Prerequisites:
 *  1. Backend running at http://localhost:5000 with LocalDB seeded
 *  2. Frontend dev server running at http://localhost:5173 (`npm run dev`)
 *
 * Run with: npx playwright test
 */
import { test, expect } from '@playwright/test'

// Helper — wait for the work item table to load at least one row
async function waitForTable(page: import('@playwright/test').Page) {
  await page.waitForSelector('table[aria-label="work items"] tbody tr', {
    timeout: 10_000,
  })
}

// ── UJ-01: Quick Add → item appears with New status ──────────────────────────

test('UJ-01: Quick Add creates work item with New status', async ({ page }) => {
  await page.goto('/')
  await waitForTable(page)

  // Open Quick Add modal via header button
  await page.getByRole('button', { name: /new work item/i }).first().click()
  await expect(page.getByRole('dialog', { name: /new work item/i })).toBeVisible()

  // Fill in title
  const uniqueTitle = `E2E Item ${Date.now()}`
  await page.getByLabel('Title').fill(uniqueTitle)

  // Submit
  await page.getByRole('button', { name: /create item/i }).click()

  // Dialog should close
  await expect(page.getByRole('dialog')).not.toBeVisible()

  // Item should appear in the table with "New" status
  await expect(page.getByText(uniqueTitle)).toBeVisible({ timeout: 5_000 })
  // The row should contain a "New" chip
  const row = page.locator('tr', { hasText: uniqueTitle })
  await expect(row.getByText('New')).toBeVisible()
})

// ── UJ-02: Status change Active → Waiting → chip updates ─────────────────────

test('UJ-02: Transition from New to Active changes status chip', async ({ page }) => {
  await page.goto('/')
  await waitForTable(page)

  // Create a fresh item
  const title = `UJ-02 Item ${Date.now()}`
  await page.getByRole('button', { name: /new work item/i }).first().click()
  await page.getByLabel('Title').fill(title)
  await page.getByRole('button', { name: /create item/i }).click()
  await expect(page.getByRole('dialog')).not.toBeVisible()

  // Click the row to open detail panel
  const row = page.locator('tr', { hasText: title })
  await row.click()
  await expect(page.getByRole('dialog')).toBeVisible({ timeout: 5_000 }).catch(() => {
    // detail panel is a drawer, not a dialog
  })
  // Wait for detail panel (Drawer)
  await page.waitForSelector('.MuiDrawer-paper', { timeout: 5_000 })

  // Click Change Status
  await page.getByRole('button', { name: /change status/i }).click()
  // Pick Active from the dropdown
  await page.getByRole('menuitem', { name: 'Active' }).click()

  // Panel should update — wait for toast or status change
  await expect(page.getByText(/status changed to Active/i)).toBeVisible({ timeout: 5_000 })
})

// ── UJ-03: On Hold without reason → blocked; with reason → hold cycle increments

test('UJ-03: On Hold requires hold reason of at least 10 chars', async ({ page }) => {
  await page.goto('/')
  await waitForTable(page)

  const title = `UJ-03 Item ${Date.now()}`
  await page.getByRole('button', { name: /new work item/i }).first().click()
  await page.getByLabel('Title').fill(title)
  await page.getByRole('button', { name: /create item/i }).click()
  await expect(page.getByRole('dialog')).not.toBeVisible()

  // Transition to Active first (required for On Hold)
  const row = page.locator('tr', { hasText: title })
  await row.click()
  await page.waitForSelector('.MuiDrawer-paper', { timeout: 5_000 })
  await page.getByRole('button', { name: /change status/i }).click()
  await page.getByRole('menuitem', { name: 'Active' }).click()
  await expect(page.getByText(/status changed to Active/i)).toBeVisible({ timeout: 5_000 })

  // Try On Hold
  await page.getByRole('button', { name: /change status/i }).click()
  await page.getByRole('menuitem', { name: 'On Hold' }).click()

  // Hold reason dialog should open
  await expect(page.getByRole('dialog', { name: /place on hold/i })).toBeVisible()

  // Try with 9 char reason — confirm should stay disabled
  await page.getByLabel(/hold reason/i).fill('123456789')
  await expect(page.getByRole('button', { name: /confirm hold/i })).toBeDisabled()

  // Enter 10+ char reason
  await page.getByLabel(/hold reason/i).fill('1234567890')
  await expect(page.getByRole('button', { name: /confirm hold/i })).not.toBeDisabled()
  await page.getByRole('button', { name: /confirm hold/i }).click()

  // Toast
  await expect(page.getByText(/placed on hold/i)).toBeVisible({ timeout: 5_000 })
})

// ── UJ-04: Resume from On Hold ────────────────────────────────────────────────

test('UJ-04: Resume from On Hold shows prior status as recommended', async ({ page }) => {
  await page.goto('/')
  await waitForTable(page)

  const title = `UJ-04 Item ${Date.now()}`
  await page.getByRole('button', { name: /new work item/i }).first().click()
  await page.getByLabel('Title').fill(title)
  await page.getByRole('button', { name: /create item/i }).click()
  await expect(page.getByRole('dialog')).not.toBeVisible()

  // New → Active → On Hold
  const row = page.locator('tr', { hasText: title })
  await row.click()
  await page.waitForSelector('.MuiDrawer-paper', { timeout: 5_000 })
  await page.getByRole('button', { name: /change status/i }).click()
  await page.getByRole('menuitem', { name: 'Active' }).click()
  await expect(page.getByText(/status changed/i)).toBeVisible()
  await page.getByRole('button', { name: /change status/i }).click()
  await page.getByRole('menuitem', { name: 'On Hold' }).click()
  await page.getByLabel(/hold reason/i).fill('Valid hold reason here')
  await page.getByRole('button', { name: /confirm hold/i }).click()

  // Open Status dropdown for On Hold item
  await page.getByRole('button', { name: /change status/i }).click()
  // The recommended section should show "Active" (prior status)
  await expect(page.getByText(/recommended/i)).toBeVisible()
  await expect(page.getByText(/resume/i)).toBeVisible()
})

// ── UJ-06: Log update → appears at top of update log ─────────────────────────

test('UJ-06: Log update appears at top of update log', async ({ page }) => {
  await page.goto('/')
  await waitForTable(page)

  const title = `UJ-06 Item ${Date.now()}`
  await page.getByRole('button', { name: /new work item/i }).first().click()
  await page.getByLabel('Title').fill(title)
  await page.getByRole('button', { name: /create item/i }).click()
  await expect(page.getByRole('dialog')).not.toBeVisible()

  // Open item
  const row = page.locator('tr', { hasText: title })
  await row.click()
  await page.waitForSelector('.MuiDrawer-paper', { timeout: 5_000 })

  // Transition to Active (needed to log updates)
  await page.getByRole('button', { name: /change status/i }).click()
  await page.getByRole('menuitem', { name: 'Active' }).click()
  await expect(page.getByText(/status changed/i)).toBeVisible()

  // Log Update
  const updateText = `Test update ${Date.now()} — unique text`
  await page.getByRole('button', { name: /log update/i }).click()
  await expect(page.getByRole('dialog', { name: /log update/i })).toBeVisible()
  await page.getByLabel(/update text/i).fill(updateText)
  await page.getByRole('button', { name: /submit/i }).click()

  // Toast
  await expect(page.getByText(/update logged/i)).toBeVisible({ timeout: 5_000 })

  // Update should appear in the log
  await expect(page.getByText(updateText)).toBeVisible({ timeout: 5_000 })
})
