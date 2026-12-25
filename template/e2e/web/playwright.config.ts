import { defineConfig, devices } from '@playwright/test'
import { API_PORT, WEB_PORT } from '@app/api/limits'

const WEB_URL = `http://localhost:${WEB_PORT}`

const SERVER = {
  reuseExistingServer: true,
  timeout: 180_000,
  gracefulShutdown: { signal: 'SIGTERM', timeout: 15_000 },
} as const

export default defineConfig({
  testDir: '.',
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: 'list',
  use: { baseURL: WEB_URL, actionTimeout: 30_000, trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command: 'pnpm --filter @app/api dev',
      url: `http://localhost:${API_PORT}/api/health`,
      ...SERVER,
    },
    { command: 'pnpm --filter @app/web dev', url: WEB_URL, ...SERVER },
  ],
})
