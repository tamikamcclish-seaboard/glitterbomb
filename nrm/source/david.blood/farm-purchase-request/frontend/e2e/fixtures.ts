import { test as base } from '@playwright/test';

/**
 * Extend Playwright's base test to automatically mock SWA authentication
 * endpoints so E2E tests can run without the SWA CLI.
 */
export const test = base.extend({
  page: async ({ page }, use) => {
    // Mock /.auth/me to return a user with both FarmManager and Procurement roles
    await page.route('**/.auth/me', route =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          clientPrincipal: {
            identityProvider: 'aad',
            userId: 'e2e-test-user',
            userDetails: 'e2e@farm.com',
            userRoles: ['authenticated', 'FarmManager', 'Procurement'],
            claims: [
              { typ: 'name', val: 'E2E Tester' },
              { typ: 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress', val: 'e2e@farm.com' },
            ],
          },
        }),
      }),
    );

    await use(page);
  },
});

export { expect } from '@playwright/test';
