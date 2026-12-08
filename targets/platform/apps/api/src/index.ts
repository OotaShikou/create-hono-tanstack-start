import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { HTTPException } from 'hono/http-exception'
import type { Bindings } from './bindings'
import { limitRequestBody } from './bodyLimit'
import { logFailure } from './log'
import { allowedOrigin } from './origins'
import { helloRoute } from './routes/hello'
import { meRoute } from './routes/me'
import { notesRoute } from './routes/notes'
import { plansRoute } from './routes/plans'
import { securityHeaders } from './securityHeaders'

const app = new Hono<{ Bindings: Bindings }>()

const UNREADABLE_BODY = 'unreadable body'

app.use('/api/*', cors({ origin: (origin, c) => allowedOrigin(origin, c.env), credentials: true }))

app.use('/api/*', securityHeaders)

app.use('/api/*', limitRequestBody)

app.onError((error, c) => {
  if (error instanceof HTTPException)
    return error.status === 400 ? c.json({ error: UNREADABLE_BODY }, 400) : error.getResponse()
  logFailure('api failed', error)
  return c.json({ error: 'internal error' }, 500)
})

const routes = app
  .route('/api/hello', helloRoute)
  .route('/api/me', meRoute)
  .route('/api/notes', notesRoute)
  .route('/api/plans', plansRoute)

export type AppType = typeof routes
export type { Bindings } from './bindings'
export default routes
