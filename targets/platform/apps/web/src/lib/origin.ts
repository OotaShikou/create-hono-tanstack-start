import { createIsomorphicFn } from '@tanstack/react-start'
import { getRequestUrl } from '@tanstack/react-start/server'

export const originOfRequest = createIsomorphicFn()
  .server(() => getRequestUrl().origin)
  .client(() => window.location.origin)
