import { serve } from '@hono/node-server'
import { drizzle } from 'drizzle-orm/libsql'
import api from './index'
import type { Bindings } from './bindings'
import { type Db, relations } from './db'
import { API_PORT } from './limits'

const port = Number(process.env.API_PORT || API_PORT)

const db: Db = drizzle({ connection: { url: 'file:../../data/app.db' }, relations })

const bindings = { ...process.env, db } as Bindings

serve({ fetch: (request) => api.fetch(request, bindings), port }, (info) =>
  console.log(`http://localhost:${info.port}`),
)
