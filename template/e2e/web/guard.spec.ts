import { expect, test } from '@playwright/test'
import { API_PORT } from '@app/api/limits'

test('ログインしていない人は、守られたページも API も開けない', async ({ page, request }) => {
  await page.goto('/')
  await expect(page.getByTestId('login')).toBeVisible()
  await expect(page).toHaveURL(/\/login$/)

  const response = await request.get(`http://localhost:${API_PORT}/api/notes`)
  expect(response.status()).toBe(401)
})
