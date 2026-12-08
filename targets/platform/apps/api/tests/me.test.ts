import { expect, test, vi } from 'vitest'
import type { Platform } from '../src/bindings'
import app from '../src/index'
import { NOTE_LIMITS } from '../src/limits'
import { apiOf } from './accounts'
import { env } from './env'
import { platformState } from './platform'

const COOKIE = 'session_token=abc'

const SET_COOKIE = ['session_token=renewed; Path=/; HttpOnly', 'theme=dark; Path=/']

const SESSION = { user: { id: 'u1', name: '山田', email: 'yamada@example.com' }, plan: 'free' }

const askedWith = async (answer: Platform['fetch']) =>
  app.request('/api/me', { headers: { cookie: COOKIE } }, { ...env, PLATFORM: { fetch: answer } })

test('ログインしている人の名前・メールアドレス・プラン・メールを送れるか・メモの数の上限が分かる', async () => {
  const response = await apiOf('me@example.com', 'standard').me.$get()
  expect(response.status).toBe(200)
  expect(await response.json()).toEqual({
    user: { id: 'user-me@example.com', name: 'me', email: 'me@example.com' },
    plan: 'standard',
    mail: { ready: false },
    noteLimit: NOTE_LIMITS.standard,
  })
})

test('ライトの人も通り、知らないプランの名前は、止まらずに無料として扱う（503 にしない）', async () => {
  const light = await apiOf('light@example.com', 'light').me.$get()
  expect(light.status).toBe(200)
  expect(await light.json()).toMatchObject({ plan: 'light', noteLimit: NOTE_LIMITS.light })

  const unknown = await askedWith(async () => Response.json({ ...SESSION, plan: 'platinum' }))
  expect(unknown.status).toBe(200)
  expect(await unknown.json()).toMatchObject({ plan: 'free', noteLimit: NOTE_LIMITS.free })
})

test('プラットフォームには、受けた Cookie をそのまま渡し、返ってきた Set-Cookie をそのまま付ける', async () => {
  const asked: Request[] = []
  const response = await askedWith(async (request) => {
    asked.push(request)
    const headers = new Headers()
    for (const cookie of SET_COOKIE) headers.append('set-cookie', cookie)
    return Response.json(SESSION, { headers })
  })

  expect(response.status).toBe(200)
  expect(response.headers.getSetCookie()).toEqual(SET_COOKIE)
  expect(asked).toHaveLength(1)
  expect(new URL(asked[0]?.url ?? '').pathname).toBe('/api/session')
  expect(asked[0]?.headers.get('cookie')).toBe(COOKIE)
})

test('ログインしていなければ 401、プラットフォームにつながらない・500・壊れた答えは 503（401 と区別する）', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
  const signedOut = await askedWith(async () =>
    Response.json({ error: 'unauthorized' }, { status: 401, headers: { 'set-cookie': 'x=1' } }),
  )
  expect(signedOut.status).toBe(401)
  expect(signedOut.headers.getSetCookie()).toEqual(['x=1'])

  const unavailable = [
    () => Promise.reject(new TypeError('fetch failed')),
    async () => new Response('boom', { status: 500 }),
    async () => Response.json({ user: { id: 'u1' } }),
    async () => new Response('<html>', { status: 200 }),
  ]
  for (const answer of unavailable) {
    const response = await askedWith(answer)
    expect(response.status).toBe(503)
    expect(await response.json()).toEqual({ error: 'platform unavailable' })
  }
})

test('メールを送れるかは、プラットフォームの mail.ready が真のときだけ。無い・壊れた値は、送れないとして読む（503 にしない）', async () => {
  const mailOf = async (mail?: unknown) => {
    const response = await askedWith(async () => Response.json({ ...SESSION, mail }))
    expect(response.status).toBe(200)
    return ((await response.json()) as { mail: unknown }).mail
  }
  for (const mail of [undefined, null, {}, { ready: 'yes' }, 'ready'])
    expect(await mailOf(mail)).toEqual({ ready: false })

  platformState.mailReady = true
  try {
    const ready = await apiOf('mail-ready@example.com').me.$get()
    expect((await ready.json()).mail).toEqual({ ready: true })
  } finally {
    platformState.mailReady = false
  }
})
