import type { SQLiteAsyncDatabase } from 'drizzle-orm/sqlite-core'
import { relations } from './relations'

export { relations }

export const AUTH_DB_PROVIDER = 'sqlite'

export type Db = SQLiteAsyncDatabase<'async', unknown, typeof relations>
