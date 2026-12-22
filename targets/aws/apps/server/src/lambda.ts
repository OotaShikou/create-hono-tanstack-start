import { fileURLToPath } from 'node:url'
import { GetSecretValueCommand, SecretsManagerClient } from '@aws-sdk/client-secrets-manager'
import { PublishCommand, SNSClient } from '@aws-sdk/client-sns'
import { handle } from '@hono/aws-lambda'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import { Hono } from 'hono'
import { defineMiddleware } from 'hono/handler'
import { connect } from '@app/api/db'
import { createServer } from './app'

const ENVIRONMENT_MISSING =
  'SERVER_SECRET_ARN と NOTES_TOPIC_ARN が要ります。公開は pnpm deploy:aws（手元で試すときは pnpm deploy:aws:local）で、Terraform が渡します（手順は README.md）'

const POOL_SIZE = 2

const CONNECT_TIMEOUT_MS = 10_000

const MIGRATION_LOCK_ID = 20_261_202

const { SERVER_SECRET_ARN, NOTES_TOPIC_ARN, AWS_ENDPOINT_URL } = process.env

if (!SERVER_SECRET_ARN || !NOTES_TOPIC_ARN) throw new Error(ENVIRONMENT_MISSING)

const endpoint = AWS_ENDPOINT_URL ? new URL(AWS_ENDPOINT_URL) : undefined

const { SecretString } = await new SecretsManagerClient({}).send(
  new GetSecretValueCommand({ SecretId: SERVER_SECRET_ARN }),
)

const { database, domain } = JSON.parse(SecretString ?? '{}')

process.env.BETTER_AUTH_URL = endpoint ? `http://${domain}:${endpoint.port}` : `https://${domain}`

const db = connect({
  host: database.host,
  port: database.port,
  user: database.username,
  password: database.password,
  database: database.dbname,
  ssl: !endpoint,
  max: POOL_SIZE,
  connectionTimeoutMillis: CONNECT_TIMEOUT_MS,
})

const lock = await db.$client.connect()
try {
  await lock.query('select pg_advisory_lock($1)', [MIGRATION_LOCK_ID])
  await migrate(db, { migrationsFolder: fileURLToPath(new URL('./migrations', import.meta.url)) })
} finally {
  lock.release(true)
}

const sns = new SNSClient({})

const publishCreatedNote = defineMiddleware(async (c, next) => {
  await next()
  if (c.res.status !== 201) return
  const { note } = JSON.parse(await c.res.clone().text())
  try {
    await sns.send(new PublishCommand({ TopicArn: NOTES_TOPIC_ARN, Message: JSON.stringify(note) }))
  } catch (error) {
    console.error('failed to publish the created note', note.id, error)
  }
})

export const handler = handle(
  new Hono().post('/api/notes', publishCreatedNote).route('/', createServer(db)),
)
