import { sqliteTable as table, text, integer } from 'drizzle-orm/sqlite-core'

export const platformSync = table('platform_sync', {
  name: text().primaryKey().notNull(),
  since: integer().notNull().default(0),
})
