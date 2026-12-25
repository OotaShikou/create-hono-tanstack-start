import { expect, test } from '@playwright/test'

const EC2_URL = 'http://127.0.0.1:2203'

test('EC2 の見本が、8080 で決めた文を返す', async ({ request }) => {
  await expect(async () => {
    const response = await request.get(EC2_URL)
    expect(await response.text()).toContain('ec2-example-ok')
  }).toPass({ timeout: 60_000 })
})
