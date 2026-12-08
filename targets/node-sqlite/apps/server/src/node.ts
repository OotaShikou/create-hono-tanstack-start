import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { serve } from '@hono/node-server'
import { drizzle } from 'drizzle-orm/libsql'
import { migrate } from 'drizzle-orm/libsql/migrator'
import { relations } from '@app/api/db'
import { WEB_PORT } from '@app/api/limits'
import { createServer } from './app'

const FILE_SCHEME = 'file:'

const databaseUrl = process.env.DATABASE_URL || `${FILE_SCHEME}../../data/app.db`
const port = Number(process.env.PORT || WEB_PORT)

if (databaseUrl.startsWith(FILE_SCHEME))
  mkdirSync(dirname(databaseUrl.slice(FILE_SCHEME.length)), { recursive: true })

const db = drizzle({
  connection: { url: databaseUrl, authToken: process.env.DATABASE_AUTH_TOKEN || undefined },
  relations,
})

await migrate(db, { migrationsFolder: fileURLToPath(new URL('./migrations', import.meta.url)) })

const server = serve({ fetch: createServer(db).fetch, port }, (info) =>
  console.log(`http://localhost:${info.port}`),
)

const shutdown = () => server.close(() => db.$client.close())

process.once('SIGINT', shutdown)
process.once('SIGTERM', shutdown)
