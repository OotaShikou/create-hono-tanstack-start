import { drizzle } from 'drizzle-orm/d1'
import app from './index'
import type { Bindings } from './bindings'
import { openScope } from './container'
import { relations } from './db'
import { removeDeletedUsers } from './deletedUsers'

type WorkerEnv = Omit<Bindings, 'db'> & { DB: D1Database }

const CLIENT_IP_HEADER = 'cf-connecting-ip'

const bindingsOf = (env: WorkerEnv) => ({ ...env, db: drizzle(env.DB, { relations }) })

const sweepDeletedUsers = async (env: WorkerEnv) => {
  const scope = openScope(bindingsOf(env))
  try {
    await removeDeletedUsers(scope)
  } finally {
    await scope.dispose()
  }
}

export default {
  fetch: (request: Request, env: WorkerEnv, ctx: ExecutionContext) =>
    app.fetch(request, { ...bindingsOf(env), CLIENT_IP_HEADER }, ctx),
  scheduled: (_controller: ScheduledController, env: WorkerEnv, ctx: ExecutionContext) => {
    ctx.waitUntil(sweepDeletedUsers(env))
  },
}
