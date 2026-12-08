import { sqliteTable as table, text, index } from 'drizzle-orm/sqlite-core'
import { createdAt } from './columns'
import { user } from './auth'

export const notes = table(
  'notes',
  {
    id: text().primaryKey().notNull(),
    body: text().notNull(),
    createdBy: text('created_by')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    createdAt: createdAt(),
  },
  (table) => [index('notes_created_by_idx').on(table.createdBy)],
)
