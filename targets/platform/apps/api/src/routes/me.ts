import { Hono } from 'hono'
import { meResource } from '../resources/me'
import { requireUser, type UserEnv } from '../user'

export const meRoute = new Hono<UserEnv>()
  .use('*', requireUser)
  .get('/', (c) => c.json(meResource(c.get('user'), c.get('plan'), c.get('mail')), 200))
