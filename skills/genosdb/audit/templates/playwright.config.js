import { defineConfig, devices } from '@playwright/test'

/**
 * Peers, not tabs: every participant is its own BrowserContext. Serial: tests share signaling relays,
 * and each run opens rooms of its own. TARGET_URL runs the suite against a deployment instead.
 * Select engines with --project; run everything on chromium, what reaches their differences on the rest.
 */
const TARGET = process.env.TARGET_URL
const PORT = process.env.PORT ?? 5180

export default defineConfig({
  testDir: 'tests',
  workers: 1,
  fullyParallel: false,
  timeout: 180_000,
  expect: { timeout: 30_000 },   // P2P convergence: relay discovery, then governance cycles
  reporter: [['list']],
  use: { baseURL: TARGET ?? `http://localhost:${PORT}/`, viewport: { width: 1400, height: 860 }, trace: 'on-first-retry' },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1400, height: 860 }, channel: 'chromium' } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'], viewport: { width: 1400, height: 860 } } },
    { name: 'webkit', use: { ...devices['Desktop Safari'], viewport: { width: 1400, height: 860 } } },
    { name: 'mobile-chrome', use: { ...devices['Pixel 7'] } },
    { name: 'mobile-safari', use: { ...devices['iPhone 15'] } }
  ],
  // A single HTML file needs only a static server; replace with the app's own dev command
  ...(TARGET ? {} : { webServer: { command: `PORT=${PORT} bun serve.js`, url: `http://localhost:${PORT}/`, reuseExistingServer: false } })
})
