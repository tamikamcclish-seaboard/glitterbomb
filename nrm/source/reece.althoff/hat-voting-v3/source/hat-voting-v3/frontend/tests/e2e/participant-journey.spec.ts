import { test, expect, Browser } from '@playwright/test';
import { wipeAll, addParticipant, drawAllApi, openVotingApi } from './helpers';

const DEV_USER = { name: 'E2E User', userId: 'e2e-user-1' };

async function authedPage(browser: Browser) {
  const ctx = await browser.newContext({
    baseURL: 'http://localhost:5173',
    extraHTTPHeaders: { 'X-Dev-User': JSON.stringify(DEV_USER) },
  });
  return { ctx, page: await ctx.newPage() };
}

test.describe('Participant Journey (T46)', () => {
  test.beforeEach(async () => { await wipeAll(); });

  test('page loads and shows HAT Voting header', async ({ browser }) => {
    const { ctx, page } = await authedPage(browser);
    await page.goto('/');
    await expect(page.locator('text=HAT Voting')).toBeVisible({ timeout: 15000 });
    await ctx.close();
  });

  test('pool shows added participants', async ({ browser }) => {
    await addParticipant('Alice');
    const { ctx, page } = await authedPage(browser);
    await page.goto('/');
    await expect(page.locator('text=Alice')).toBeVisible({ timeout: 15000 });
    await ctx.close();
  });

  test('voting panel appears when voting is opened', async ({ browser }) => {
    await addParticipant('Carol');
    await drawAllApi();
    await openVotingApi();
    const { ctx, page } = await authedPage(browser);
    await page.goto('/');
    await expect(page.locator('text=Cast Your Vote')).toBeVisible({ timeout: 15000 });
    await ctx.close();
  });
});
