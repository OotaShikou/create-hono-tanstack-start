import { testClient } from 'hono/testing'
import app from '../src/index'
import type { Session } from '../src/platform'
import { env } from './env'
import { signedInCookie } from './platform'

export const apiOf = (email: string, plan?: Session['plan']) =>
  testClient(app, env, undefined, { headers: { cookie: signedInCookie(email, plan) } }).api
