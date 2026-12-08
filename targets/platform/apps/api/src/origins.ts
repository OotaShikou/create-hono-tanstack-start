import type { Bindings } from './bindings'

const LOCALHOST = /^http:\/\/localhost:\d+$/

export const allowedOrigin = (origin: string, env: Bindings) =>
  (env.WEB_ORIGIN ? origin === env.WEB_ORIGIN.replace(/\/$/, '') : LOCALHOST.test(origin))
    ? origin
    : null
