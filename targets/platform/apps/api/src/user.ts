import { defineMiddleware } from 'hono/handler'
import type { DiEnv } from './container'
import { allowedOrigin } from './origins'
import type { Session } from './platform'

export type UserEnv = DiEnv & {
  Variables: { user: Session['user']; plan: Session['plan']; mail: Session['mail'] }
}

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])

export const requireUser = defineMiddleware<UserEnv>(async (c, next) => {
  const result = await c.var.di.get('platform').findSession(c.req.header('Cookie'))
  if (result.kind === 'unavailable') return c.json({ error: 'platform unavailable' }, 503)
  for (const cookie of result.cookies) c.header('Set-Cookie', cookie, { append: true })
  if (result.kind === 'signedOut') return c.json({ error: 'unauthorized' }, 401)
  const origin = c.req.header('Origin')
  if (origin && !SAFE_METHODS.has(c.req.method) && !allowedOrigin(origin, c.env))
    return c.json({ error: 'forbidden origin' }, 403)
  c.set('user', result.session.user)
  c.set('plan', result.session.plan)
  c.set('mail', result.session.mail)
  return next()
})
