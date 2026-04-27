import { defineConfig, devices } from '@playwright/test'

/**
 * Playwright E2E test configuration.
 * Tests run against the dev stack (frontend: http://localhost:5173, backend: http://localhost:5000)
 * Start both servers before running: `npm run dev` + `dotnet run` in backend.
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,   // integration tests need sequential DB state
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: 1,
  reporter: 'html',
  use: {
    baseURL: 'http://localhost:5173',
    trace: 'on-first-retry',
    // Simulate SWA auth by injecting the principal header via request interception
    extraHTTPHeaders: {
      'X-MS-CLIENT-PRINCIPAL': Buffer.from(
        JSON.stringify({
          identityProvider: 'aad',
          userId: 'e2e-test-user',
          userDetails: 'e2e@workcock.pit',
          userRoles: ['Executive'],
        }),
      ).toString('base64'),
    },
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  // Do NOT start webServer automatically — dev must start manually (full stack needed)
})
