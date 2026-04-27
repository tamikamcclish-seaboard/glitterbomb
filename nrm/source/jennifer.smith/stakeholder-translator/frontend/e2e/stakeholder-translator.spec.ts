import { test, expect, type Page } from '@playwright/test';

/**
 * Mock the SWA /.auth/me endpoint so the app renders without real Entra ID.
 */
async function mockAuth(page: Page) {
  await page.route('**/.auth/me', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        clientPrincipal: {
          identityProvider: 'aad',
          userId: 'e2e-user',
          userDetails: 'e2e@seaboardfoods.com',
          userRoles: ['authenticated'],
          claims: [
            { typ: 'name', val: 'E2E Tester' },
            {
              typ: 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress',
              val: 'e2e@seaboardfoods.com',
            },
          ],
        },
      }),
    }),
  );
}

test.describe('Stakeholder Translator', () => {
  test.beforeEach(async ({ page }) => {
    await mockAuth(page);
    await page.goto('/');
  });

  test('shows header with app title and user initials', async ({ page }) => {
    await expect(page.getByText('Stakeholder Translator')).toBeVisible();
    await expect(page.getByText('ET', { exact: true })).toBeVisible(); // E2E Tester → ET
  });

  test('renders input area with placeholder', async ({ page }) => {
    const textarea = page.getByPlaceholder(/paste or type/i);
    await expect(textarea).toBeVisible();
  });

  test('shows word count as user types', async ({ page }) => {
    const textarea = page.getByPlaceholder(/paste or type/i);
    await textarea.fill('one two three four five');
    await expect(page.getByText('5 / 3,000 words')).toBeVisible();
  });

  test('has all three lens chips selected by default', async ({ page }) => {
    await expect(page.getByText('Operations')).toBeVisible();
    await expect(page.getByText('Accounting / Finance')).toBeVisible();
    await expect(page.getByText('Sales / Marketing')).toBeVisible();

    // All should be aria-pressed=true by default
    const opsBtn = page.getByRole('button', { name: /Operations/ });
    await expect(opsBtn).toHaveAttribute('aria-pressed', 'true');
  });

  test('translate button is disabled when input is empty', async ({ page }) => {
    const btn = page.getByRole('button', { name: /translate/i });
    await expect(btn).toBeDisabled();
  });

  test('translate button enables when text is entered', async ({ page }) => {
    const textarea = page.getByPlaceholder(/paste or type/i);
    await textarea.fill('This is a technical update about our ERP migration.');
    const btn = page.getByRole('button', { name: /translate/i });
    await expect(btn).toBeEnabled();
  });
});
