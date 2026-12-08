import { Hono } from 'hono'
import type { DiEnv } from '../container'
import { PLANS_CACHE_MS } from '../limits'
import { plansOf } from '../plans'

const PLANS_UNAVAILABLE = 'plans unavailable'

export const plansRoute = new Hono<DiEnv>().get('/', async (c) => {
  const plans = await plansOf(c.var.di.get('platform'), Date.now())
  if (!plans) return c.json({ error: PLANS_UNAVAILABLE }, 503)
  c.header('Cache-Control', `public, max-age=${PLANS_CACHE_MS / 1000}`)
  return c.json(plans, 200)
})
