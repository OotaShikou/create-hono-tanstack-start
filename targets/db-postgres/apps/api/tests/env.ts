import { PGlite } from '@electric-sql/pglite'
import { PGLiteSocketServer } from '@electric-sql/pglite-socket'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import type { Bindings } from '../src/bindings'
import { connect } from '../src/db'

const server = new PGLiteSocketServer({ db: new PGlite(), port: 0, maxConnections: 10 })
await server.start()

const db = connect({
  connectionString: `postgresql://postgres:postgres@${server.getServerConn()}/postgres`,
})
await migrate(db, { migrationsFolder: 'migrations' })

export const env: Bindings = {
  db,
  BETTER_AUTH_SECRET: 'test-only-secret-not-for-real-use-0123456789',
}
