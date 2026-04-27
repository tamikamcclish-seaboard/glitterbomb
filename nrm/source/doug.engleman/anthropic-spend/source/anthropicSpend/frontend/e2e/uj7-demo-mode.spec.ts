// Verifies: SPEC.md UJ7 — Demo mode: no real Anthropic calls, banner visible
import { test, expect } from '@playwright/test';

test('demo mode: banner visible, no Anthropic API calls', async ({ page }) => {
  // Track any requests to api.anthropic.com
  const anthropicCalls: string[] = [];
  page.on('request', req => {
    if (req.url().includes('api.anthropic.com')) anthropicCalls.push(req.url());
  });

  await page.goto('/');

  // Expect setup page first
  await expect(page.getByRole('heading', { name: /Claude API Spend/i })).toBeVisible();

  // Click demo mode
  await page.getByRole('button', { name: /use demo mode/i }).click();

  // Demo banner should appear
  await expect(
    page.locator('[data-testid="demo-banner"], .border-accent').first()
  ).toBeVisible({ timeout: 5000 });

  // No anthropic.com calls made
  expect(anthropicCalls).toHaveLength(0);
});
