// ============================================================
// 3GTMS → OMS Integration Dashboard — Quick Demo (30-45s)
//
// Records a compact walkthrough of both dashboard pages.
// Run: node node_modules/@playwright/test/cli.js test demo/
// Video output: test-results/
// ============================================================

const { test, expect } = require('@playwright/test');

test('3GTMS to OMS Dashboard Feature Demo', async ({ page }) => {

  // ── SCENE 1 — Dashboard overview  (0:00 – 0:05) ──
  await page.goto('/');
  await page.waitForSelector('text=Integration Monitor');
  await page.waitForTimeout(2500);

  // ── SCENE 2 — Scroll through dashboard  (0:05 – 0:15) ──
  // Smooth scroll to errors table, then loads table
  const errorsHeader = page.locator('h2:has-text("Errors")');
  await errorsHeader.scrollIntoViewIfNeeded();
  await page.waitForTimeout(2000);

  const loadsHeader = page.locator('h2:has-text("Recent Loads")');
  await loadsHeader.scrollIntoViewIfNeeded();
  await page.waitForTimeout(2000);

  // Scroll back to top
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
  await page.waitForTimeout(1000);

  // ── SCENE 3 — Navigate to Load Lookup  (0:15 – 0:17) ──
  await page.click('text=Load Lookup');
  await page.waitForSelector('text=Look up processing status');
  await page.waitForTimeout(1000);

  // ── SCENE 4 — Search a load  (0:17 – 0:27) ──
  const searchInput = page.locator('input[aria-label="Load ID"]');
  await searchInput.click();
  for (const char of '5470005') {
    await searchInput.press(char);
    await page.waitForTimeout(50);
  }
  await page.waitForTimeout(300);
  await page.click('button:has-text("Search")');
  await page.waitForTimeout(1500);

  // Scroll through results
  const opsPanel = page.locator('text=Operational Path');
  if (await opsPanel.count() > 0) {
    await opsPanel.scrollIntoViewIfNeeded();
    await page.waitForTimeout(1500);
  }
  const analyticsPanel = page.locator('text=Analytics Path');
  if (await analyticsPanel.count() > 0) {
    await analyticsPanel.scrollIntoViewIfNeeded();
    await page.waitForTimeout(1500);
  }

  // ── SCENE 5 — Not-found case  (0:27 – 0:34) ──
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
  await page.waitForTimeout(400);
  await searchInput.fill('');
  for (const char of '9999999') {
    await searchInput.press(char);
    await page.waitForTimeout(50);
  }
  await page.click('button:has-text("Search")');
  await page.waitForTimeout(1500);
  await expect(page.locator('text=Load not found')).toBeVisible();

  // ── SCENE 6 — Back to dashboard  (0:34 – 0:38) ──
  await page.click('nav >> text=Dashboard');
  await page.waitForSelector('text=Integration Monitor');
  await page.waitForTimeout(2000);
});
