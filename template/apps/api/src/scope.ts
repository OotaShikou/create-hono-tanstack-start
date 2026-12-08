import { createMiddleware } from 'hono/factory'
import type { DiEnv, openScope } from './container'
import { logFailure } from './log'

export const withScope = (open: typeof openScope) =>
  createMiddleware<DiEnv>(async (c, next) => {
    const scope = open(c.env)
    c.set('di', scope)
    try {
      await next()
    } finally {
      try {
        await scope.dispose()
      } catch (error) {
        logFailure('scope dispose failed', error)
      }
    }
  })
