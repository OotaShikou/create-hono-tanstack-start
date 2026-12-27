import { GetObjectCommand, NoSuchKey, S3Client } from '@aws-sdk/client-s3'
import { expect, test } from '@playwright/test'

const PASSWORD = 'e2e-password-1'

const ENVIRONMENT_MISSING =
  'E2E_FLOCI_ENDPOINT と E2E_NOTES_BUCKET が要ります。pnpm e2e:aws で流してください（手元の AWS に載せたものが相手です）'

const { E2E_FLOCI_ENDPOINT, E2E_NOTES_BUCKET } = process.env

if (!E2E_FLOCI_ENDPOINT || !E2E_NOTES_BUCKET) throw new Error(ENVIRONMENT_MISSING)

const s3 = new S3Client({
  endpoint: E2E_FLOCI_ENDPOINT,
  region: 'us-east-1',
  forcePathStyle: true,
  credentials: { accessKeyId: 'test', secretAccessKey: 'test' },
})

const stored = async (id: string) => {
  try {
    const { Body } = await s3.send(
      new GetObjectCommand({ Bucket: E2E_NOTES_BUCKET, Key: `notes/${id}.json` }),
    )
    return await Body?.transformToString()
  } catch (error) {
    if (error instanceof NoSuchKey) return undefined
    throw error
  }
}

test('メモを足すと、控えが S3 に入る', async ({ request, baseURL }) => {
  const body = `e2e ${crypto.randomUUID()}`
  const signUp = await request.post('/api/auth/sign-up/email', {
    headers: { origin: baseURL! },
    data: { email: `e2e-${crypto.randomUUID()}@example.com`, password: PASSWORD, name: 'e2e' },
  })
  expect(signUp.status()).toBe(200)

  const created = await request.post('/api/notes', { data: { body } })
  expect(created.status()).toBe(201)
  const { note } = await created.json()
  await expect.poll(() => stored(note.id), { timeout: 30_000 }).toContain(body)
})
