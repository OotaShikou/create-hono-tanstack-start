import { expect, type Page } from '@playwright/test'
import { API_PORT } from '@app/api/limits'

export const API = process.env.E2E_SERVER_URL ?? `http://localhost:${API_PORT}`

export const PASSWORD = 'e2e-password-1'

export const newEmail = () => `e2e-${crypto.randomUUID()}@example.com`

export const signUp = async (page: Page) => {
  const response = await page.request.post(`${API}/api/auth/sign-up/email`, {
    headers: { origin: API },
    data: { email: newEmail(), password: PASSWORD, name: 'e2e' },
  })
  expect(response.status()).toBe(200)
}
