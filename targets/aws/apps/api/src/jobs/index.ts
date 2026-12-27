import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { zValidator } from '@hono/zod-validator'
import { Hono } from 'hono'
import { z } from 'zod'
import { logFailure } from '../log'

const BUCKET_MISSING =
  'NOTES_BUCKET が要ります。公開は pnpm deploy:aws（手元で試すときは pnpm deploy:aws:local）で、Terraform が渡します（手順は README.md）'

const { NOTES_BUCKET } = process.env

if (!NOTES_BUCKET) throw new Error(BUCKET_MISSING)

const s3 = new S3Client({})

const noteSchema = z.object({ id: z.string(), body: z.string(), createdAt: z.number() })

const messageSchema = z.object({ path: z.string(), body: z.string() })

const jobsRoute = new Hono()
  .onError((error, c) => {
    logFailure('job failed', error)
    return c.json({ error: 'job failed' }, 500)
  })
  .post('/notes/archive', zValidator('json', noteSchema), async (c) => {
    const note = c.req.valid('json')
    await s3.send(
      new PutObjectCommand({
        Bucket: NOTES_BUCKET,
        Key: `notes/${note.id}.json`,
        Body: JSON.stringify(note),
        ContentType: 'application/json',
      }),
    )
    return c.body(null, 204)
  })

export type JobsType = typeof jobsRoute

export type JobMessage = z.infer<typeof messageSchema>

export const runJob = async (message: string) => {
  const { path, body } = messageSchema.parse(JSON.parse(message))
  const response = await jobsRoute.request(path, {
    method: 'POST',
    body,
    headers: { 'content-type': 'application/json' },
  })
  if (!response.ok)
    throw new Error(`job ${path} failed with ${response.status}: ${await response.text()}`)
}
