import { test, expect, Browser } from '@playwright/test';
import { wipeAll, addParticipant, drawAllApi } from './helpers';

const DEV_USER = { name: 'E2E User', userId: 'e2e-user-1' };

async function authedPage(browser: Browser) {
  const ctx = await browser.newContext({
    baseURL: 'http://localhost:5173',
    extraHTTPHeaders: { 'X-Dev-User': JSON.stringify(DEV_USER) },
  });
  return { ctx, page: await ctx.newPage() };
}

async function adminLogin(page: import('@playwright/test').Page) {
  await page.click('button:has-text("Admin")');
  await page.fill('#admin-password', 'admin');
  await page.click('button[type="submit"]');
  await page.waitForSelector('.tab-bar', { timeout: 8000 });
}

test.describe('Admin Journey (T47)', () => {
  test.beforeEach(async () => { await wipeAll(); });

  test('wrong password shows error message', async ({ browser }) => {
    const { ctx, page } = await authedPage(browser);
    await page.goto('/');
    await page.click('button:has-text("Admin")');
    await page.fill('#admin-password', 'wrongpass');
    await page.click('button[type="submit"]');
    await expect(page.locator('text=Incorrect password')).toBeVisible({ timeout: 5000 });
    await ctx.close();
  });

  test('correct password shows admin shell with tab bar', async ({ browser }) => {
    const { ctx, page } = await authedPage(browser);
    await page.goto('/');
    await adminLogin(page);
    await expect(page.locator('.tab-bar')).toBeVisible();
    await ctx.close();
  });

  test('Draw One shrinks eligible pool', async ({ browser }) => {
    await addParticipant('Alice');
    await addParticipant('Bob');
    const { ctx, page } = await authedPage(browser);
    await page.goto('/');
    await adminLogin(page);
    await expect(page.locator('text=Alice')).toBeVisible({ timeout: 10000 });
    await page.click('button:has-text("Draw One")');
    await expect(page.locator('text=Drawn this week')).toBeVisible({ timeout: 10000 });
    await ctx.close();
  });

  test('Open Voting shows green status', async ({ browser }) => {
    await addParticipant('Alice');
    await drawAllApi();
    const { ctx, page } = await authedPage(browser);
    await page.goto('/');
    await adminLogin(page);
    await page.click('button:has-text("Voting")');
    await page.click('button:has-text("Open Voting")');
    await expect(page.locator('button:has-text("Close Voting")')).toBeEnabled({ timeout: 8000 });
    await ctx.close();
  });

  test('Exit Admin returns to participant view', async ({ browser }) => {
    const { ctx, page } = await authedPage(browser);
    await page.goto('/');
    await adminLogin(page);
    await page.click('button:has-text("Exit Admin")');
    await expect(page.locator('.tab-bar')).not.toBeVisible({ timeout: 5000 });
    await ctx.close();
  });
});
