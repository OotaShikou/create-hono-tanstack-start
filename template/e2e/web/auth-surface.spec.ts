import { expect, test } from '@playwright/test'
import { CLOSED_PATHS, createAuth } from '@app/api/auth'
import { API_PORT, WEB_PORT } from '@app/api/limits'

const PASSWORD = 'e2e-password-1'

const KEPT = [
  '/callback/:id',
  '/error',
  '/expo-authorization-proxy',
  '/get-session',
  '/reset-password/:token',
  '/sign-in/email',
  '/sign-in/social',
  '/sign-out',
  '/sign-up/email',
]

const API = process.env.E2E_SERVER_URL ?? `http://localhost:${API_PORT}`

const WEB_ORIGIN = process.env.E2E_SERVER_URL ?? `http://localhost:${WEB_PORT}`

const { api } = createAuth({
  db: undefined as never,
  BETTER_AUTH_SECRET: `${crypto.randomUUID()}${crypto.randomUUID()}`,
})

const endpoints = Object.values(api)
  .filter(({ path }) => path)
  .map(({ path, options }) => ({ path, method: [options.method].flat()[0] ?? 'GET' }))

const spellings = (path: string) => [path, `${path}/`, `/${path}`, path.toUpperCase()]

test('ログインの口は、残す口か閉じた口のどちらかに入っていて、口が増えたら落ちる', () => {
  const found = endpoints.map(({ path }) => path)
  const known = [...KEPT, ...CLOSED_PATHS]
  expect({
    unknown: found.filter((path) => !known.includes(path)),
    missing: known.filter((path) => !found.includes(path)),
    both: KEPT.filter((path) => CLOSED_PATHS.includes(path)),
  }).toEqual({ unknown: [], missing: [], both: [] })
})

test('閉じた口は、ログインした状態でも 404 で、残した口の /get-session は 200', async ({
  request,
}) => {
  const email = `e2e-${crypto.randomUUID()}@example.com`
  const call = (path: string, method: string, data: object = {}) =>
    request.fetch(`${API}/api/auth${path}`, {
      method,
      headers: { origin: WEB_ORIGIN },
      data: method === 'GET' ? undefined : data,
      maxRedirects: 0,
    })
  const signUp = await call('/sign-up/email', 'POST', { email, password: PASSWORD, name: 'e2e' })
  expect(signUp.status()).toBe(200)
  const signedInEmail = async () => {
    const response = await call('/get-session', 'GET')
    expect(response.status()).toBe(200)
    const session = (await response.json()) as Awaited<ReturnType<typeof api.getSession>>
    return session?.user.email
  }
  expect(await signedInEmail()).toBe(email)

  const statuses: [string, number][] = []
  for (const { path, method } of endpoints.filter(({ path }) => CLOSED_PATHS.includes(path)))
    for (const spelling of spellings(path))
      statuses.push([spelling, (await call(spelling, method)).status()])
  expect(statuses.filter(([, status]) => status !== 404)).toEqual([])
  expect(await signedInEmail()).toBe(email)
})
