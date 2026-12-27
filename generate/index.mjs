import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { MESSAGES, format, withoutLanguage } from '../language.mjs'
import { apply } from './apply.mjs'
import { crud } from './crud/index.mjs'

const GENERATORS = { crud }

const DATABASES = { 'drizzle-orm/pg-core': 'postgres', 'drizzle-orm/sqlite-core': 'sqlite' }

const API_SRC = join('apps', 'api', 'src')

const dbOf = (root) => {
  const columns = join(root, API_SRC, 'db', 'schema', 'columns.ts')
  if (!existsSync(columns)) return undefined
  const text = readFileSync(columns, 'utf8')
  return Object.entries(DATABASES).find(([module]) => text.includes(module))?.[1]
}

const appProblem = (root, say) => {
  if (!existsSync(join(root, API_SRC, 'limits.ts'))) return say('genNeedsApp', { dir: root })
  if (!existsSync(join(root, API_SRC, 'auth.ts'))) return say('genNoOwnLogin')
  return dbOf(root) === undefined ? say('genUnknownDb') : null
}

export const generate = (argv, lang) => {
  const say = (key, params) => format(MESSAGES[lang][key], params)
  const [name, ...args] = withoutLanguage(argv)
  const generator = GENERATORS[name]
  if (generator === undefined) {
    console.log(say('genUsage'))
    return name === undefined ? 0 : 1
  }
  const root = process.cwd()
  const problem = appProblem(root, say)
  if (problem !== null) {
    console.error(problem)
    return 1
  }
  const plan = generator.plan(args, { say, db: dbOf(root), root })
  if (plan.problem === undefined) return apply(plan, { say, root })
  console.error(plan.problem)
  return 1
}
