import { expect, test } from '@playwright/test'
import { API_PORT } from '@app/api/limits'

const API = process.env.E2E_SERVER_URL ?? `http://localhost:${API_PORT}`

test('ログインしていない人は、守られたページも API も開けない', async ({ page, request }) => {
  await page.goto('/')
  await expect(page.getByTestId('login')).toBeVisible()
  await expect(page).toHaveURL(/\/login$/)

  const response = await request.get(`${API}/api/notes`)
  expect(response.status()).toBe(401)
})
