import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests/e2e',
  testMatch: '**/*.spec.ts',
  timeout: 60_000,
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:4173',
    headless: true,
    viewport: { width: 1440, height: 900 },
  },
  webServer: {
    command: 'node tests/e2e/serve.mjs .output/chrome-mv3 4173',
    url: 'http://127.0.0.1:4173/newtab.html',
    reuseExistingServer: true,
    timeout: 20_000,
  },
})
