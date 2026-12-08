import type { SQLiteAsyncDatabase } from 'drizzle-orm/sqlite-core'
import { relations } from './relations'

export { relations }

export type Db = SQLiteAsyncDatabase<'async', unknown, typeof relations>
