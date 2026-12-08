import { z } from 'zod'
import type { Bindings } from './bindings'
import { PLANS, PLATFORM_API_PORT, PLATFORM_TIMEOUT_MS } from './limits'
import { logFailure } from './log'

const BINDING_ORIGIN = 'http://localhost'

const HTTP_ORIGIN = `http://localhost:${PLATFORM_API_PORT}`

const mailSchema = z.object({ ready: z.boolean().catch(false) })

const sessionSchema = z.object({
  user: z.object({ id: z.string(), name: z.string(), email: z.string() }),
  plan: z.enum(PLANS).catch('free'),
  mail: mailSchema.catch({ ready: false }),
})

export type Session = z.infer<typeof sessionSchema>

type SessionResult =
  | { kind: 'signedIn'; cookies: string[]; session: Session }
  | { kind: 'signedOut'; cookies: string[] }
  | { kind: 'unavailable' }

export const platformClient = (env: Bindings) => {
  const request = (
    path: string,
    init: RequestInit = {},
    timeoutMs = PLATFORM_TIMEOUT_MS,
  ): Promise<Response> => {
    const withTimeout = { ...init, signal: AbortSignal.timeout(timeoutMs) }
    return env.PLATFORM
      ? env.PLATFORM.fetch(new Request(`${BINDING_ORIGIN}${path}`, withTimeout))
      : fetch(`${HTTP_ORIGIN}${path}`, withTimeout)
  }

  const findSession = async (cookie: string | undefined): Promise<SessionResult> => {
    try {
      const res = await request('/api/session', { headers: cookie ? { cookie } : {} })
      const cookies = res.headers.getSetCookie()
      if (res.status === 401) return { kind: 'signedOut', cookies }
      if (res.status !== 200) throw new Error(`HTTP ${res.status}`)
      return { kind: 'signedIn', cookies, session: sessionSchema.parse(await res.json()) }
    } catch (error) {
      logFailure('platform session failed', error)
      return { kind: 'unavailable' }
    }
  }

  return { fetch: request, findSession }
}

export type PlatformClient = ReturnType<typeof platformClient>
