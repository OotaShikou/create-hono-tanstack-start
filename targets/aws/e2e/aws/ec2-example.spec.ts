import { expect, test } from '@playwright/test'

test('EC2 の見本が、8080 で決めた文を返す', async ({ request }) => {
  await expect(async () => {
    const response = await request.get(process.env.E2E_EC2_URL!)
    expect(await response.text()).toContain('ec2-example-ok')
  }).toPass({ timeout: 60_000 })
})
