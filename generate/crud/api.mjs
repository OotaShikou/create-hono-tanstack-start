import { edit, importFrom, rewrite } from '../code.mjs'
import { tableSource } from './table.mjs'

const RELATIONS = 'apps/api/src/db/relations.ts'
const CONTAINER = 'apps/api/src/container.ts'
const INDEX = 'apps/api/src/index.ts'
const LIMITS = 'apps/api/src/limits.ts'

const zodOf = ({ one, errorsName }, { name, type, optional, SCREAMING }) => {
  const limit = (suffix) => `${one.SCREAMING}_${SCREAMING}_${suffix}`
  const error = (suffix) => `${errorsName}.${name}${suffix}`
  const nullable = (schema) => (optional ? `${schema}.nullable()` : schema)
  if (type === 'boolean') return 'z.boolean()'
  if (type === 'integer')
    return nullable(
      `z.int(${error('Invalid')}).min(${limit('MIN')}, ${error('Invalid')}).max(${limit('MAX')}, ${error('Invalid')})`,
    )
  if (type === 'date') return nullable(`z.iso.date(${error('NotDate')})`)
  const max = `.max(${limit('MAX')}, ${error('TooLong')})`
  return optional
    ? `z.string().trim()${max}.transform((value) => value || null)`
    : `z.string().trim().min(1, ${error('Empty')})${max}`
}

const modelText = ({ one, many }) => `import { and, eq } from 'drizzle-orm'
import type { Db } from '../db'
import { ${many.name} } from '../db/schema/${many.name}'

type ${one.Pascal}Input = Omit<typeof ${many.name}.$inferInsert, 'id' | 'createdBy' | 'createdAt'>

export const ${one.name}Model = (db: Db) => ({
  list: async (userId: string) =>
    db.query.${many.name}.findMany({
      where: { createdBy: userId },
      orderBy: { createdAt: 'desc', id: 'desc' },
    }),

  create: async (userId: string, input: ${one.Pascal}Input) => {
    const [created] = await db
      .insert(${many.name})
      .values({ ...input, id: crypto.randomUUID(), createdBy: userId })
      .returning()
    if (!created) throw new Error('${one.name} insert returned no row')
    return created
  },

  update: async (id: string, userId: string, input: ${one.Pascal}Input) => {
    const [updated] = await db
      .update(${many.name})
      .set(input)
      .where(and(eq(${many.name}.id, id), eq(${many.name}.createdBy, userId)))
      .returning()
    return updated
  },

  remove: async (id: string, userId: string) => {
    const deleted = await db
      .delete(${many.name})
      .where(and(eq(${many.name}.id, id), eq(${many.name}.createdBy, userId)))
      .returning({ id: ${many.name}.id })
    return deleted.length > 0
  },
})
`

const resourceText = ({
  one,
  many,
  fields,
}) => `import type { ${many.name} } from '../db/schema/${many.name}'

export const ${one.name}Resource = (row: typeof ${many.name}.$inferSelect) => ({
  id: row.id,
${fields.map(({ name }) => `  ${name}: row.${name},`).join('\n')}
  createdAt: row.createdAt.getTime(),
})
`

const routeText = (m) => {
  const { one, many, fields, consts, errors, errorsName } = m
  const imported = [...consts.map(([name]) => name), ...(errors.length > 0 ? [errorsName] : [])]
  const di = `c.var.di.get('${many.name}')`
  return `import { Hono } from 'hono'
import { zValidator } from '@hono/zod-validator'
import { z } from 'zod'
${importFrom(imported.sort(), '../limits')}import { ${one.name}Resource } from '../resources/${one.name}'
import { requireUser, type UserEnv } from '../user'
import { badInput } from './schemas'

const ${one.name}Schema = z.strictObject({
${fields.map((field) => `  ${field.name}: ${zodOf(m, field)},`).join('\n')}
})

export const ${many.name}Route = new Hono<UserEnv>()
  .use('*', requireUser)
  .get('/', async (c) =>
    c.json({ ${many.name}: (await ${di}.list(c.var.user.id)).map(${one.name}Resource) }, 200),
  )
  .post('/', zValidator('json', ${one.name}Schema, badInput), async (c) => {
    const ${one.name} = await ${di}.create(c.var.user.id, c.req.valid('json'))
    return c.json({ ${one.name}: ${one.name}Resource(${one.name}) }, 201)
  })
  .patch('/:id', zValidator('json', ${one.name}Schema, badInput), async (c) => {
    const ${one.name} = await ${di}.update(c.req.param('id'), c.var.user.id, c.req.valid('json'))
    if (!${one.name}) return c.json({ error: '${one.name} not found' }, 404)
    return c.json({ ${one.name}: ${one.name}Resource(${one.name}) }, 200)
  })
  .delete('/:id', async (c) => {
    if (!(await ${di}.remove(c.req.param('id'), c.var.user.id)))
      return c.json({ error: '${one.name} not found' }, 404)
    return c.body(null, 204)
  })
`
}

const limitsText = ({ consts, errors, errorsName }) =>
  [
    ...consts.map(([name, value]) => `export const ${name} = ${value}\n\n`),
    ...(errors.length > 0
      ? [
          `export const ${errorsName} = {\n${errors.map(([key, code]) => `  ${key}: '${code}',`).join('\n')}\n} as const\n\n`,
        ]
      : []),
  ].join('')

export const apiFiles = (m, db) => [
  { path: `apps/api/src/db/schema/${m.many.name}.ts`, text: tableSource(db, m) },
  { path: `apps/api/src/models/${m.one.name}.ts`, text: modelText(m) },
  { path: `apps/api/src/resources/${m.one.name}.ts`, text: resourceText(m) },
  { path: `apps/api/src/routes/${m.many.name}.ts`, text: routeText(m) },
]

export const apiEdits = (m) => {
  const { one, many } = m
  const schema = `${many.name}Schema`
  const createdByUser = `r.one.user({ from: r.${many.name}.createdBy, to: r.user.id, optional: false })`
  const limits = limitsText(m)
  return [
    edit(
      RELATIONS,
      "import * as … from './schema/…'",
      /^import \* as \w+ from '\.\/schema\/\w+'$/gm,
      `\nimport * as ${schema} from './schema/${many.name}'`,
    ),
    rewrite(
      RELATIONS,
      'defineRelations(authSchema, …)',
      /defineRelations\(\s*(\w+Schema)\s*,/,
      'defineRelations({ ...$1 },',
    ),
    edit(
      RELATIONS,
      'defineRelations({ ...authSchema, … }',
      /defineRelations\(\s*\{[^}]*\.\.\.\w+Schema/g,
      `, ...${schema}`,
    ),
    edit(
      RELATIONS,
      '(r) => ({',
      /\(r\) => \(\{\n/g,
      `  ${many.name}: {\n    createdByUser: ${createdByUser},\n  },\n`,
    ),
    edit(
      CONTAINER,
      "import … from '…'",
      /^import .+ from '[^']+'$/gm,
      `\nimport { ${one.name}Model } from './models/${one.name}'`,
    ),
    edit(
      CONTAINER,
      'const root = new Container() … .registerFactory(',
      /const root = new Container\(\)[\s\S]*?(?=\n\n)/g,
      `\n  .registerFactory('${many.name}', (c) => ${one.name}Model(c.get('db')), ['db'], 'scoped')`,
    ),
    edit(
      INDEX,
      "import … from './routes/…'",
      /^import .+ from '\.\/routes\/\w+'$/gm,
      `\nimport { ${many.name}Route } from './routes/${many.name}'`,
    ),
    edit(
      INDEX,
      '.route(',
      /\.route\('[^']*', \w+\)/g,
      `\n    .route('/api/${many.kebab}', ${many.name}Route)`,
    ),
    ...(limits === ''
      ? []
      : [edit(LIMITS, 'export const WEB_PORT', /^(?=export const WEB_PORT )/gm, limits)]),
  ]
}
