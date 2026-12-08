import { drizzle } from 'drizzle-orm/libsql'
import { migrate } from 'drizzle-orm/libsql/migrator'
import type { Bindings } from '../src/bindings'
import { relations } from '../src/db'

const db = drizzle({ connection: { url: ':memory:' }, relations })
await migrate(db, { migrationsFolder: 'migrations' })

export const env: Bindings = {
  db,
  BETTER_AUTH_SECRET: 'test-only-secret-not-for-real-use-0123456789',
}
