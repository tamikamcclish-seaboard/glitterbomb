import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  retries: 0,
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:5173',
    trace: 'on-first-retry',
    actionTimeout: 10000,
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command: 'node src/index.ts',
      cwd: '../backend',
      url: 'http://localhost:3001/api/health',
      reuseExistingServer: true,
      timeout: 30000,
      env: {
        NODE_ENV: 'development',
        PORT: '3001',
        SQLITE_PATH: './data/hat-voting-e2e.db',
        SESSION_SECRET: 'e2e-test-secret-long-enough',
        ADMIN_SUPER_USERS: 'reece.althoff@seaboardfoods.com',
        FRONTEND_URL: 'http://localhost:5173',
      },
    },
    {
      command: 'node node_modules/vite/bin/vite.js',
      url: 'http://localhost:5173',
      reuseExistingServer: true,
      timeout: 30000,
    },
  ],
});
