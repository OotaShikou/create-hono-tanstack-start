import { fileURLToPath } from 'node:url'
import { serve } from '@hono/node-server'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import { connect } from '@app/api/db'
import { WEB_PORT } from '@app/api/limits'
import { createServer } from './app'

const DATABASE_URL_MISSING =
  'DATABASE_URL が要ります。PostgreSQL の接続文字列（例: postgres://ユーザー名:パスワード@ホスト:5432/データベース名）を環境変数に入れてください（手順は README.md）'

const POOL_SIZE = 10

const connectionString = process.env.DATABASE_URL
if (!connectionString) {
  console.error(DATABASE_URL_MISSING)
  process.exit(1)
}

const port = Number(process.env.PORT || WEB_PORT)

const db = connect({ connectionString, max: POOL_SIZE })

await migrate(db, { migrationsFolder: fileURLToPath(new URL('./migrations', import.meta.url)) })

const server = serve({ fetch: createServer(db).fetch, port }, (info) =>
  console.log(`http://localhost:${info.port}`),
)

const shutdown = () => server.close(() => db.$client.end())

process.once('SIGINT', shutdown)
process.once('SIGTERM', shutdown)
