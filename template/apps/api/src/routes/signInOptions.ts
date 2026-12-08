import { Hono } from 'hono'
import { socialProviders } from '../auth'
import type { Bindings } from '../bindings'

export const signInOptionsRoute = new Hono<{ Bindings: Bindings }>().get('/', (c) => {
  const { google, github } = socialProviders(c.env)
  return c.json({ google: google !== undefined, github: github !== undefined }, 200)
})
