import { mkdirSync } from 'node:fs'
import { defineConfig } from 'drizzle-kit'

const DATA_DIR = '../../data'

mkdirSync(DATA_DIR, { recursive: true })

export default defineConfig({
  dialect: 'sqlite',
  schema: './src/db/schema',
  out: './migrations',
  dbCredentials: { url: `file:${DATA_DIR}/app.db` },
})
