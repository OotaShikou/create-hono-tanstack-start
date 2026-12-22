import { defineConfig, devices } from '@playwright/test'

const ENVIRONMENT_MISSING =
  'E2E_SERVER_URL・E2E_FLOCI_ENDPOINT・E2E_NOTES_BUCKET・E2E_EC2_URL が要ります。pnpm e2e:aws で流してください（手元の AWS に載せたものが相手です）'

const { E2E_SERVER_URL, E2E_FLOCI_ENDPOINT, E2E_NOTES_BUCKET, E2E_EC2_URL } = process.env

if (!E2E_SERVER_URL || !E2E_FLOCI_ENDPOINT || !E2E_NOTES_BUCKET || !E2E_EC2_URL)
  throw new Error(ENVIRONMENT_MISSING)

const desktop = { use: { ...devices['Desktop Chrome'] } }

export default defineConfig({
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: 'list',
  use: { baseURL: E2E_SERVER_URL, actionTimeout: 30_000, trace: 'retain-on-failure' },
  projects: [
    { name: 'web', testDir: '../web', ...desktop },
    { name: 'aws', testDir: '.', ...desktop },
  ],
})
