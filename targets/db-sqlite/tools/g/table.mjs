const COLUMNS = {
  string: { uses: 'text', define: (column) => `text(${column}).notNull()` },
  text: { uses: 'text', define: (column) => `text(${column}).notNull()` },
  integer: { uses: 'integer', define: (column) => `integer(${column}).notNull()` },
  boolean: {
    uses: 'integer',
    define: (column) =>
      `integer(${column ? `${column}, ` : ''}{ mode: 'boolean' }).default(false).notNull()`,
  },
}

export const tableSource = ({ many, fields }) => {
  const uses = ['text', 'index', ...fields.map(({ type }) => COLUMNS[type].uses)]
  const columns = fields.map(
    ({ name, type, column }) => `    ${name}: ${COLUMNS[type].define(column)},`,
  )
  return `import { sqliteTable as table, ${[...new Set(uses)].sort().join(', ')} } from 'drizzle-orm/sqlite-core'
import { createdAt } from './columns'
import { user } from './auth'

export const ${many.name} = table(
  '${many.snake}',
  {
    id: text().primaryKey().notNull(),
${columns.join('\n')}
    createdBy: text('created_by')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    createdAt: createdAt(),
  },
  (table) => [index('${many.snake}_created_by_idx').on(table.createdBy)],
)
`
}
