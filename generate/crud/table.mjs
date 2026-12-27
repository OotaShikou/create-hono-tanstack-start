const COMMON = {
  string: { uses: 'text', define: (column) => `text(${column})` },
  text: { uses: 'text', define: (column) => `text(${column})` },
  integer: { uses: 'integer', define: (column) => `integer(${column})` },
}

const DIALECTS = {
  sqlite: {
    from: 'drizzle-orm/sqlite-core',
    table: 'sqliteTable',
    id: 'text().primaryKey().notNull()',
    boolean: {
      uses: 'integer',
      define: (column) =>
        `integer(${column ? `${column}, ` : ''}{ mode: 'boolean' }).default(false)`,
    },
  },
  postgres: {
    from: 'drizzle-orm/pg-core',
    table: 'pgTable',
    id: 'text().primaryKey()',
    boolean: { uses: 'boolean', define: (column) => `boolean(${column}).default(false)` },
  },
}

export const tableSource = (db, { many, fields }) => {
  const { from, table, id, boolean } = DIALECTS[db]
  const columns = { ...COMMON, boolean }
  const uses = ['text', 'index', ...fields.map(({ type }) => columns[type].uses)]
  const lines = fields.map(
    ({ name, type, column, optional }) =>
      `    ${name}: ${columns[type].define(column)}${optional ? '' : '.notNull()'},`,
  )
  return `import { ${table} as table, ${[...new Set(uses)].sort().join(', ')} } from '${from}'
import { createdAt } from './columns'
import { user } from './auth'

export const ${many.name} = table(
  '${many.snake}',
  {
    id: ${id},
${lines.join('\n')}
    createdBy: text('created_by')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    createdAt: createdAt(),
  },
  (table) => [index('${many.snake}_created_by_idx').on(table.createdBy)],
)
`
}
