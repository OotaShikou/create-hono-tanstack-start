import { createMiddleware } from 'hono/factory'
import { createAuth } from './auth'
import type { Bindings } from './bindings'
import { allowedOrigin } from './origins'

export type UserEnv = {
  Bindings: Bindings
  Variables: { user: { id: string; name: string } }
}

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])

export const requireUser = createMiddleware<UserEnv>(async (c, next) => {
  const session = await createAuth(c.env).api.getSession({ headers: c.req.raw.headers })
  if (!session) return c.json({ error: 'unauthorized' }, 401)
  const origin = c.req.header('Origin')
  if (origin && !SAFE_METHODS.has(c.req.method) && !allowedOrigin(origin, c.env))
    return c.json({ error: 'forbidden origin' }, 403)
  c.set('user', { id: session.user.id, name: session.user.name })
  return next()
})
