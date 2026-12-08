import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { HTTPException } from 'hono/http-exception'
import { limitRequestBody } from './bodyLimit'
import { type DiEnv, openScope } from './container'
import { logFailure } from './log'
import { allowedOrigin } from './origins'
import { helloRoute } from './routes/hello'
import { notesRoute } from './routes/notes'
import { signInOptionsRoute } from './routes/signInOptions'
import { withScope } from './scope'
import { securityHeaders } from './securityHeaders'

const UNREADABLE_BODY = 'unreadable body'

export const createApp = (open = openScope) => {
  const app = new Hono<DiEnv>()

  app.use(
    '/api/*',
    cors({ origin: (origin, c) => allowedOrigin(origin, c.env), credentials: true }),
  )

  app.use('/api/*', securityHeaders)

  app.use('/api/*', limitRequestBody)

  app.use('/api/*', withScope(open))

  app.onError((error, c) => {
    if (error instanceof HTTPException)
      return error.status === 400 ? c.json({ error: UNREADABLE_BODY }, 400) : error.getResponse()
    logFailure('api failed', error)
    return c.json({ error: 'internal error' }, 500)
  })

  app.on(['GET', 'POST'], '/api/auth/*', (c) => c.var.di.get('auth').handler(c.req.raw))

  return app
    .route('/api/hello', helloRoute)
    .route('/api/sign-in-options', signInOptionsRoute)
    .route('/api/notes', notesRoute)
}

export type AppType = ReturnType<typeof createApp>
export type { Bindings } from './bindings'
export default createApp()
