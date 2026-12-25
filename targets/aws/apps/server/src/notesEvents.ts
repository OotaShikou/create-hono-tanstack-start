import { PublishCommand, SNSClient } from '@aws-sdk/client-sns'
import { defineMiddleware } from 'hono/handler'

const TOPIC_MISSING =
  'NOTES_TOPIC_ARN が要ります。公開は pnpm deploy:aws（手元で試すときは pnpm deploy:aws:local）で、Terraform が渡します（手順は README.md）'

const { NOTES_TOPIC_ARN } = process.env

if (!NOTES_TOPIC_ARN) throw new Error(TOPIC_MISSING)

const sns = new SNSClient({})

export const publishCreatedNote = defineMiddleware(async (c, next) => {
  await next()
  if (c.res.status !== 201) return
  const { note } = JSON.parse(await c.res.clone().text())
  try {
    await sns.send(new PublishCommand({ TopicArn: NOTES_TOPIC_ARN, Message: JSON.stringify(note) }))
  } catch (error) {
    console.error('failed to publish the created note', note.id, error)
  }
})
