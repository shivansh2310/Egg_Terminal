import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './tests',
  timeout: 90_000,
  expect: { timeout: 20_000 },
  workers: 1,
  use: {
    baseURL: process.env.TERMINAL_URL || 'http://127.0.0.1:3000',
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
  },
});
