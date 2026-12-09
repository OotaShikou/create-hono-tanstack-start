import { expect, test } from '@playwright/test'

const PASSWORD = 'e2e-password-1'

test('アカウントを作り、ログインし直して、メモを足して消す', async ({ page }) => {
  const email = `e2e-${crypto.randomUUID()}@example.com`
  const body = `e2e ${crypto.randomUUID()}`

  await page.goto('/login?mode=signup')
  await page.getByTestId('login-email').fill(email)
  await page.getByTestId('login-password').fill(PASSWORD)
  await page.getByTestId('login-sign-up').click()
  await expect(page.getByTestId('home-page')).toBeVisible()

  await page.getByTestId('header-sign-out').click()
  await expect(page.getByTestId('login')).toBeVisible()
  await page.getByTestId('login-email').fill(email)
  await page.getByTestId('login-password').fill(PASSWORD)
  await page.getByTestId('login-submit').click()
  await expect(page.getByTestId('home-page')).toBeVisible()

  await page.getByTestId('notes-input').fill(body)
  await page.getByTestId('notes-add').click()
  const row = page.getByTestId('notes-row').filter({ hasText: body })
  await expect(row).toBeVisible()

  await row.getByTestId('notes-delete').click()
  await row.getByTestId('notes-delete-yes').click()
  await expect(row).toBeHidden()
  await expect(page.getByTestId('notes-empty')).toBeVisible()
})
