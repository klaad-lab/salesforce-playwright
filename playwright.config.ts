import { defineConfig, devices } from '@playwright/test';
import { urls } from './data/urls';
import { config } from 'dotenv';
config(); // loads .env into process.env

export default defineConfig({
  globalSetup: './utils/globalSetup',
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [
    ['html', { outputFolder: 'reports/html', open: 'never' }],
    ['json', { outputFile: 'reports/results.json' }],
    ['allure-playwright', { outputFolder: 'allure-results', suiteTitle: true }],
    ['list'],
    ['./utils/slackReporter.ts'],
  ],
  use: {
    baseURL: urls.sandbox.login,
    headless: false,
    trace: 'on-first-retry',
    screenshot: 'on',
    video: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
    },
  ],
});
