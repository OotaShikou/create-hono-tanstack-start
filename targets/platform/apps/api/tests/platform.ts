import type { Platform } from '../src/bindings'
import type { Session } from '../src/platform'

const COOKIE_NAME = 'my-platform.session_token'

const sessions = new Map<string, Omit<Session, 'mail'>>()

export const platformState = {
  down: false,
  mailReady: false,
  plansCalls: 0,
  plansAnswer: {
    open: true,
    plans: ['free', 'light', 'standard'],
    prices: { light: 1480, standard: 4980 },
    tax: 'included',
  } as unknown,
}

const tokenOf = (cookie: string | null) =>
  cookie
    ?.split(';')
    .map((part) => part.trim().split('='))
    .find(([name]) => name === COOKIE_NAME)?.[1]

const plansResponse = () => {
  platformState.plansCalls += 1
  return platformState.down
    ? Response.json({ error: 'down' }, { status: 503 })
    : Response.json(platformState.plansAnswer)
}

export const platform: Platform = {
  fetch: async (request) => {
    if (new URL(request.url).pathname === '/api/plans') return plansResponse()
    const token = tokenOf(request.headers.get('cookie'))
    const session = token ? sessions.get(token) : undefined
    return session
      ? Response.json({ ...session, mail: { ready: platformState.mailReady } })
      : Response.json({ error: 'unauthorized' }, { status: 401 })
  },
}

export const signedInCookie = (email: string, plan: Session['plan'] = 'free') => {
  const token = crypto.randomUUID()
  sessions.set(token, {
    user: { id: `user-${email}`, name: email.split('@')[0] ?? email, email },
    plan,
  })
  return `${COOKIE_NAME}=${token}`
}
