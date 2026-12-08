import type { Bindings } from './bindings'
import { API_PORT } from './limits'

const LOCALHOST = /^http:\/\/localhost:\d+$/

const DEV_ORIGINS = ['http://localhost:*']
export const MOBILE_ORIGIN = 'my-app://'
const MOBILE_DEV_ORIGINS = ['exp://**']

const DEFAULT_AUTH_URL = `http://localhost:${API_PORT}`

const LOCAL_HOSTS = ['localhost', '127.0.0.1']

export const authUrlOf = (env: Bindings) => env.BETTER_AUTH_URL ?? DEFAULT_AUTH_URL

export const isLocal = (env: Bindings) => {
  const { hostname } = new URL(authUrlOf(env))
  return LOCAL_HOSTS.includes(hostname) || hostname.endsWith('.localhost')
}

const webOrigins = (env: Bindings) => [
  ...(env.WEB_ORIGIN ? [env.WEB_ORIGIN.replace(/\/$/, '')] : []),
  new URL(authUrlOf(env)).origin,
]

export const trustedOrigins = (env: Bindings) => [
  ...webOrigins(env),
  ...(isLocal(env) ? DEV_ORIGINS : []),
  MOBILE_ORIGIN,
  ...(isLocal(env) ? MOBILE_DEV_ORIGINS : []),
]

export const allowedOrigin = (origin: string, env: Bindings) =>
  webOrigins(env).includes(origin) || (isLocal(env) && LOCALHOST.test(origin)) ? origin : null
