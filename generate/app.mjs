import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

export const API_SRC = join('apps', 'api', 'src')

const DATABASES = { 'drizzle-orm/pg-core': 'postgres', 'drizzle-orm/sqlite-core': 'sqlite' }

const DEPLOYS = [
  ['cloudflare', 'deploy.cf.mjs'],
  ['aws', 'infra'],
  ['node', join('apps', 'server', 'build.node.mjs')],
]

const LOGINS = [
  ['own', join(API_SRC, 'auth.ts')],
  ['platform', join(API_SRC, 'platform.ts')],
]

const dbOf = (root) => {
  const columns = join(root, API_SRC, 'db', 'schema', 'columns.ts')
  if (!existsSync(columns)) return undefined
  const text = readFileSync(columns, 'utf8')
  return Object.entries(DATABASES).find(([module]) => text.includes(module))?.[1]
}

const onlyOne = (markers, root) => {
  const found = markers.filter(([, path]) => existsSync(join(root, path)))
  return found.length === 1 ? found[0][0] : undefined
}

export const appOf = (root) => ({
  db: dbOf(root),
  deploy: onlyOne(DEPLOYS, root),
  login: onlyOne(LOGINS, root),
  mobile: existsSync(join(root, 'apps', 'mobile')),
})
