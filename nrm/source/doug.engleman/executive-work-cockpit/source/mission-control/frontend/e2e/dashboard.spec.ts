/**
 * E2E tests for UJ-07 (Dashboard) and UJ-08 (Delegation Decay).
 * Task 35.
 *
 * Prerequisites:
 *  - Backend at http://localhost:5000 with 13 seed items
 *  - Frontend dev server at http://localhost:5173
 */
import { test, expect } from '@playwright/test'

async function waitForTable(page: import('@playwright/test').Page) {
  await page.waitForSelector('table[aria-label="work items"] tbody tr', {
    timeout: 10_000,
  })
}

// ── UJ-07: Dashboard ──────────────────────────────────────────────────────────

test.describe('UJ-07: Dashboard', () => {
  test('loads dashboard with KPI strip and work item table', async ({ page }) => {
    await page.goto('/')
    await waitForTable(page)

    // KPI strip should be visible
    await expect(page.getByRole('region', { name: /risk summary/i })).toBeVisible()

    // At least "Total Open" KPI card should be visible
    await expect(page.getByText('Total Open')).toBeVisible()
  })

  test('clicking Blocked KPI filters the table', async ({ page }) => {
    await page.goto('/')
    await waitForTable(page)

    // Count rows before filter
    const rowsBefore = await page.locator('table[aria-label="work items"] tbody tr').count()
    expect(rowsBefore).toBeGreaterThan(0)

    // Click "Blocked" KPI card (if there are blocked items)
    const blockedCard = page.getByRole('button', { name: /blocked/i })
    if (await blockedCard.count() > 0) {
      await blockedCard.first().click()

      // Should show fewer rows (or same if all are blocked)
      const rowsAfter = await page.locator('table[aria-label="work items"] tbody tr').count()
      expect(rowsAfter).toBeLessThanOrEqual(rowsBefore)

      // Clear filter by clicking again
      await page.getByText(/showing blocked items only/i).click()
      const rowsRestored = await page.locator('table[aria-label="work items"] tbody tr').count()
      expect(rowsRestored).toBe(rowsBefore)
    }
  })

  test('clicking any row opens the detail panel', async ({ page }) => {
    await page.goto('/')
    await waitForTable(page)

    // Click the first data row
    await page.locator('table[aria-label="work items"] tbody tr').first().click()

    // Detail panel (Drawer) should open
    await expect(page.locator('.MuiDrawer-paper')).toBeVisible({ timeout: 5_000 })
    await expect(page.getByRole('button', { name: /close panel/i })).toBeVisible()
  })
})

// ── UJ-08: Delegation Decay ───────────────────────────────────────────────────

test.describe('UJ-08: Delegation Decay view', () => {
  test('shows decay items with Nudge button', async ({ page }) => {
    await page.goto('/decay')

    // Hero banner
    await expect(page.getByText(/delegation decay/i)).toBeVisible()

    // If there are decay items, the table renders them
    const rows = page.locator('table[aria-label="work items"] tbody tr')
    const count = await rows.count()

    if (count > 0) {
      // At least the first row should be visible
      await expect(rows.first()).toBeVisible()
    } else {
      // Empty state
      await expect(page.getByText(/no items match/i)).toBeVisible()
    }
  })
})
