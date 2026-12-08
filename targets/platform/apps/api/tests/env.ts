import { drizzle } from 'drizzle-orm/d1'
import { migrate } from 'drizzle-orm/d1/migrator'
import { Miniflare } from 'miniflare'
import type { Bindings } from '../src/bindings'
import { relations } from '../src/db'
import { platform } from './platform'

const miniflare = new Miniflare({
  workers: [
    {
      config: {
        name: 'test',
        compatibilityDate: '2026-11-27',
        env: { DB: { type: 'd1', id: 'test' } },
      },
      legacy: { serviceWorkerScript: 'addEventListener("fetch", () => {})' },
    },
  ],
})
const db = drizzle(await miniflare.getD1Database('DB'), { relations })
await migrate(db, { migrationsFolder: 'migrations' })

export const env: Bindings = {
  db,
  PLATFORM: platform,
  PLATFORM_SECRET: 'test-only-platform-secret',
}
