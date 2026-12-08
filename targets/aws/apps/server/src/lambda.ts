import { fileURLToPath } from 'node:url'
import { GetSecretValueCommand, SecretsManagerClient } from '@aws-sdk/client-secrets-manager'
import { handle } from '@hono/aws-lambda'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import { connect } from '@app/api/db'
import { createServer } from './app'

const SECRET_ARN_MISSING =
  'DATABASE_SECRET_ARN が要ります。公開は pnpm deploy:aws（手元で試すときは pnpm deploy:aws:local）で、DB の秘密の場所が自動で渡されます（手順は README.md）'

const POOL_SIZE = 2

const CONNECT_TIMEOUT_MS = 10_000

const MIGRATION_LOCK_ID = 20_261_202

const { DATABASE_SECRET_ARN } = process.env

if (!DATABASE_SECRET_ARN) throw new Error(SECRET_ARN_MISSING)

const { SecretString } = await new SecretsManagerClient({}).send(
  new GetSecretValueCommand({ SecretId: DATABASE_SECRET_ARN }),
)

const { host, port, username, password, dbname } = JSON.parse(SecretString ?? '{}')

const db = connect({
  host,
  port,
  user: username,
  password,
  database: dbname,
  ssl: true,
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

export const handler = handle(createServer(db))
