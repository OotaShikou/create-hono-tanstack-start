import { Socket } from 'node:net'
import app from './index'
import type { Bindings } from './bindings'
import { connect } from './db'

type WorkerEnv = Omit<Bindings, 'db'> & { HYPERDRIVE: Hyperdrive }

const LOCAL_SOCKET = import.meta.env.DEV ? { stream: () => new Socket() } : {}

const CLIENT_IP_HEADER = 'cf-connecting-ip'

export default {
  async fetch(request: Request, env: WorkerEnv, ctx: ExecutionContext) {
    const db = connect({
      connectionString: env.HYPERDRIVE.connectionString,
      max: 5,
      ...LOCAL_SOCKET,
    })
    const response = await app.fetch(request, { ...env, db, CLIENT_IP_HEADER }, ctx)
    ctx.waitUntil(db.$client.end())
    return response
  },
}
