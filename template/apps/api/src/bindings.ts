import type { Db } from './db'

export type Bindings = {
  db: Db
  BETTER_AUTH_SECRET: string
  BETTER_AUTH_URL?: string
  WEB_ORIGIN?: string
  CLIENT_IP_HEADER?: string
  GOOGLE_CLIENT_ID?: string
  GOOGLE_CLIENT_SECRET?: string
  GITHUB_CLIENT_ID?: string
  GITHUB_CLIENT_SECRET?: string
}
