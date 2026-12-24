import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: 'tests', timeout: 60_000, workers: 2, reporter: 'line',
  use: { baseURL: process.env.SITE ?? 'http://127.0.0.1:5199' },
  webServer: { command: 'npx vite --port 5199 --host 127.0.0.1', url: 'http://127.0.0.1:5199', reuseExistingServer: true },
  projects: [{ name: 'phone', use: { channel: 'chrome', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } }, { name: 'desktop', use: { channel: 'chrome', viewport: { width: 1440, height: 900 } } },
    { name: 'iphone', testMatch: /(app|guide|fund)\.spec/, use: { ...devices['iPhone 14'] } }],
})
