import type { SQSHandler } from 'aws-lambda'
import { runJob } from '@app/api/jobs'

export const handler: SQSHandler = async ({ Records }) => {
  for (const { body } of Records) await runJob(body)
}
