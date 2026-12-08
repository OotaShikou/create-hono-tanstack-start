import type { Db } from './db'

export type Platform = {
  fetch: (request: Request) => Promise<Response>
}

export type Bindings = {
  db: Db
  PLATFORM?: Platform
  PLATFORM_SECRET: string
  WEB_ORIGIN?: string
  CLIENT_IP_HEADER?: string
}
