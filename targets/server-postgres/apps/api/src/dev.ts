import { serve } from '@hono/node-server'
import api from './index'
import type { Bindings } from './bindings'
import { connect } from './db'
import { API_PORT } from './limits'

const DATABASE_URL_MISSING =
  'DATABASE_URL が要ります。pnpm dev は手元の DB を一緒に起こして渡します。単独で起こすときは、PostgreSQL の接続文字列を環境変数に入れてください（手順は README.md）'

const POOL_SIZE = 10

const connectionString = process.env.DATABASE_URL
if (!connectionString) {
  console.error(DATABASE_URL_MISSING)
  process.exit(1)
}

const port = Number(process.env.API_PORT || API_PORT)

const bindings = { ...process.env, db: connect({ connectionString, max: POOL_SIZE }) } as Bindings

serve({ fetch: (request) => api.fetch(request, bindings), port }, (info) =>
  console.log(`http://localhost:${info.port}`),
)
