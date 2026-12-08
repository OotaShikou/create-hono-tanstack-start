import { drizzle } from 'drizzle-orm/d1'
import app from './index'
import type { Bindings } from './bindings'
import { relations } from './db'

type WorkerEnv = Omit<Bindings, 'db'> & { DB: D1Database }

const CLIENT_IP_HEADER = 'cf-connecting-ip'

export default {
  fetch: (request: Request, env: WorkerEnv, ctx: ExecutionContext) =>
    app.fetch(request, { ...env, db: drizzle(env.DB, { relations }), CLIENT_IP_HEADER }, ctx),
}
