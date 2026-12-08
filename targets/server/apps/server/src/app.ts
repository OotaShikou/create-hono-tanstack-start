import { fileURLToPath } from 'node:url'
import { serveStatic } from '@hono/node-server/serve-static'
import { Hono } from 'hono'
import api from '@app/api'
import type { Bindings } from '@app/api'
import type { Db } from '@app/api/db'
import web from '../../web/dist/server/server.js'

const CLIENT_DIR = fileURLToPath(new URL('./client', import.meta.url))

const IMMUTABLE = 'public, max-age=31536000, immutable'

export const createServer = (db: Db) => {
  const bindings = { ...process.env, db } as Bindings
  return new Hono()
    .all('/api/*', (c) => api.fetch(c.req.raw, bindings))
    .use(
      '/assets/*',
      async (c, next) => {
        await next()
        if (c.res.status === 200) c.header('Cache-Control', IMMUTABLE)
      },
      serveStatic({ root: CLIENT_DIR }),
    )
    .all('*', (c) => web.fetch(c.req.raw))
}
