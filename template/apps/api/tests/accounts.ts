import type { Bindings } from '../src/bindings'
import app from '../src/index'
import { env } from './env'

export const PASSWORD = 'correct-horse-battery-staple'

type Options = { password?: string; headers?: Record<string, string>; bindings?: Bindings }

const post = (path: string, body: object, { headers, bindings = env }: Options) =>
  app.request(
    path,
    {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body: JSON.stringify(body),
    },
    bindings,
  )

export const signUp = (email: string, { password = PASSWORD, ...options }: Options = {}) =>
  post('/api/auth/sign-up/email', { email, password, name: email.split('@')[0] }, options)

export const signIn = (email: string, { password = PASSWORD, ...options }: Options = {}) =>
  post('/api/auth/sign-in/email', { email, password }, options)

export const cookieOf = (response: Response) =>
  response.headers
    .getSetCookie()
    .map((value) => value.split(';')[0])
    .join('; ')
