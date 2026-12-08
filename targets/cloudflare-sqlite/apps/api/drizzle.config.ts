import { existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { defineConfig } from 'drizzle-kit'

const LOCAL_D1_DIR = '.cloudflare/state/v3/d1/miniflare-D1DatabaseObject'

const localD1 = existsSync(LOCAL_D1_DIR)
  ? readdirSync(LOCAL_D1_DIR).find(
      (file) => file.endsWith('.sqlite') && !file.startsWith('metadata'),
    )
  : undefined

export default defineConfig({
  dialect: 'sqlite',
  schema: './src/db/schema',
  out: './migrations',
  ...(localD1 ? { dbCredentials: { url: join(LOCAL_D1_DIR, localD1) } } : {}),
})
