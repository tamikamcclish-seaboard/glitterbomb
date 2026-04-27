/**
 * Accessibility audit using axe-core via Playwright.
 * Tests WCAG 2.1 AA compliance on key application screens.
 *
 * Prerequisites:
 *  - Backend running at http://localhost:5000
 *  - Frontend dev server at http://localhost:5173
 */
import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

async function waitForContent(page: import('@playwright/test').Page, timeout = 5000) {
  await page.waitForLoadState('networkidle', { timeout })
}

test.describe('Accessibility — WCAG 2.1 AA', () => {
  test('Dashboard page has no critical/serious violations', async ({ page }) => {
    await page.goto('/')
    await waitForContent(page)

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa'])
      .analyze()

    const critical = results.violations.filter((v) => v.impact === 'critical')
    const serious  = results.violations.filter((v) => v.impact === 'serious')

    if (critical.length > 0 || serious.length > 0) {
      console.error('Critical violations:', JSON.stringify(critical, null, 2))
      console.error('Serious violations:', JSON.stringify(serious, null, 2))
    }

    expect(critical.length, 'No critical a11y violations on Dashboard').toBe(0)
    expect(serious.length, 'No serious a11y violations on Dashboard').toBe(0)
  })

  test('Delegation Decay page has no critical/serious violations', async ({ page }) => {
    await page.goto('/decay')
    await waitForContent(page)

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa'])
      .analyze()

    const critical = results.violations.filter((v) => v.impact === 'critical')
    const serious  = results.violations.filter((v) => v.impact === 'serious')

    expect(critical.length, 'No critical a11y violations on Decay page').toBe(0)
    expect(serious.length, 'No serious a11y violations on Decay page').toBe(0)
  })

  test('On Hold Review page has no critical/serious violations', async ({ page }) => {
    await page.goto('/on-hold')
    await waitForContent(page)

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa'])
      .analyze()

    const critical = results.violations.filter((v) => v.impact === 'critical')
    const serious  = results.violations.filter((v) => v.impact === 'serious')

    expect(critical.length, 'No critical a11y violations on On Hold page').toBe(0)
    expect(serious.length, 'No serious a11y violations on On Hold page').toBe(0)
  })

  test('Quick Add modal has no critical/serious violations', async ({ page }) => {
    await page.goto('/')
    await waitForContent(page)

    // Open modal
    await page.getByRole('button', { name: /new work item/i }).first().click()
    await page.waitForSelector('[role="dialog"]', { timeout: 5_000 })

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa'])
      .analyze()

    const critical = results.violations.filter((v) => v.impact === 'critical')
    const serious  = results.violations.filter((v) => v.impact === 'serious')

    expect(critical.length, 'No critical a11y violations in QuickAdd modal').toBe(0)
    expect(serious.length, 'No serious a11y violations in QuickAdd modal').toBe(0)
  })
})
