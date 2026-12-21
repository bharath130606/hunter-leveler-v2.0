import { defineConfig } from '@playwright/test';
import { existsSync } from 'node:fs';

const port = Number(process.env.CAIRN_TEST_PORT || 4182);
const baseURL = 'http://127.0.0.1:' + port + '/hunter-leveler-v2.0/';
const executablePath =
  process.env.CHROMIUM_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined);

export default defineConfig({
  testDir: 'tests',
  testMatch: '**/*.spec.ts',
  workers: 2,
  fullyParallel: true,
  retries: 0,
  timeout: 65000,
  expect: { timeout: 7000 },
  reporter: 'list',
  forbidOnly: true,
  outputDir: 'test-results',
  use: {
    actionTimeout: 8000,
    baseURL,
    timezoneId: 'Asia/Kolkata',
    viewport: { width: 1366, height: 768 },
    contextOptions: { reducedMotion: 'reduce' },
    launchOptions: { executablePath },
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'node scripts/serve.mjs',
    url: baseURL,
    env: { PORT: String(port) },
    reuseExistingServer: false,
  },
});
