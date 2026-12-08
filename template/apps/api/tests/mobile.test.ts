import { testClient } from 'hono/testing'
import { expect, test } from 'vitest'
import { createAuth } from '../src/auth'
import app from '../src/index'
import { MOBILE_ORIGIN } from '../src/origins'
import { cookieOf, signUp } from './accounts'
import { env } from './env'

const EXPO_GO_ORIGIN = 'exp://192.168.0.5:8081'

test('スマホ: expo-origin つきでアカウントを作り、Cookie だけでメモを足して見られる', async () => {
  const account = await signUp('phone@example.com', { headers: { 'expo-origin': MOBILE_ORIGIN } })
  expect(account.status).toBe(200)
  const { api } = testClient(app, env, undefined, { headers: { cookie: cookieOf(account) } })
  expect((await api.notes.$post({ json: { body: 'スマホのメモ' } })).status).toBe(201)
  expect((await api.notes.$get()).status).toBe(200)
})

test('スマホ: Expo のプラグインが入っている', async () => {
  const proxy = await app.request('/api/auth/expo-authorization-proxy', {}, env)
  expect(proxy.status).toBe(400)
})

test('スマホ: 信頼する origin は、アプリの scheme と、手元の Expo Go だけ', async () => {
  const local = await createAuth(env).$context
  const published = await createAuth({ ...env, BETTER_AUTH_URL: 'https://api.example.com' })
    .$context
  expect(local.isTrustedOrigin(MOBILE_ORIGIN)).toBe(true)
  expect(local.isTrustedOrigin(EXPO_GO_ORIGIN)).toBe(true)
  expect(local.isTrustedOrigin('evil://')).toBe(false)
  expect(published.isTrustedOrigin(MOBILE_ORIGIN)).toBe(true)
  expect(published.isTrustedOrigin(EXPO_GO_ORIGIN)).toBe(false)
})
