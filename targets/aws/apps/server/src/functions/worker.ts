import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3'
import type { SQSHandler } from 'aws-lambda'

const BUCKET_MISSING =
  'NOTES_BUCKET が要ります。公開は pnpm deploy:aws（手元で試すときは pnpm deploy:aws:local）で、Terraform が渡します（手順は README.md）'

const { NOTES_BUCKET } = process.env

if (!NOTES_BUCKET) throw new Error(BUCKET_MISSING)

const s3 = new S3Client({})

export const handler: SQSHandler = async ({ Records }) => {
  for (const { body } of Records)
    await s3.send(
      new PutObjectCommand({
        Bucket: NOTES_BUCKET,
        Key: `notes/${JSON.parse(body).id}.json`,
        Body: body,
        ContentType: 'application/json',
      }),
    )
}
