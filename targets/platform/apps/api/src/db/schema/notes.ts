import { sqliteTable as table, text, index } from 'drizzle-orm/sqlite-core'
import { createdAt } from './columns'

export const notes = table(
  'notes',
  {
    id: text().primaryKey().notNull(),
    body: text().notNull(),
    createdBy: text('created_by').notNull(),
    createdAt: createdAt(),
  },
  (table) => [index('notes_created_by_idx').on(table.createdBy)],
)
