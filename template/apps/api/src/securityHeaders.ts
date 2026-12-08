import { defineMiddleware } from 'hono/handler'

export const securityHeaders = defineMiddleware(async (c, next) => {
  await next()
  if (c.res.status === 101) return
  c.header('X-Content-Type-Options', 'nosniff')
  c.header('Referrer-Policy', 'no-referrer')
  c.header('Strict-Transport-Security', 'max-age=31536000; includeSubDomains')
})
