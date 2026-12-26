import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 45_000,
  use: {
    baseURL: 'http://127.0.0.1:4173',
  },
  webServer: {
    command: 'node tests/e2e/serve.mjs .output/chrome-mv3 4173',
    port: 4173,
    reuseExistingServer: true,
  },
})
