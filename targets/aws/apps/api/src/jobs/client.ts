import { PublishCommand, SNSClient } from '@aws-sdk/client-sns'
import { hc } from 'hono/client'
import type { JobMessage, JobsType } from './index'

const TOPIC_MISSING =
  'JOBS_TOPIC_ARN が要ります。公開は pnpm deploy:aws（手元で試すときは pnpm deploy:aws:local）で、Terraform が渡します（手順は README.md）'

const { JOBS_TOPIC_ARN } = process.env

if (!JOBS_TOPIC_ARN) throw new Error(TOPIC_MISSING)

const sns = new SNSClient({})

const publish: typeof fetch = async (input, init) => {
  const request = new Request(input, init)
  const message: JobMessage = { path: new URL(request.url).pathname, body: await request.text() }
  await sns.send(new PublishCommand({ TopicArn: JOBS_TOPIC_ARN, Message: JSON.stringify(message) }))
  return new Response(null, { status: 202 })
}

export const jobs = hc<JobsType>('http://jobs', { fetch: publish })
