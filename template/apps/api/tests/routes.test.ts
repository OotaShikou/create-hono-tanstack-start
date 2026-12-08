import { expect, test } from 'vitest'
import app from '../src/index'
import { env } from './env'

const PUBLIC_ROUTES = /^\/api\/(hello|sign-in-options|auth\/)/

test('ログインが要るルートは、ログインなしだと 401', async () => {
  const guarded = app.routes.filter(
    ({ method, path }) => method !== 'ALL' && !PUBLIC_ROUTES.test(path),
  )
  expect(guarded.length).toBeGreaterThan(0)
  for (const { method, path } of guarded) {
    const res = await app.request(path.replace(/:[^/]+/g, 'x'), { method }, env)
    expect(res.status, `${method} ${path}`).toBe(401)
  }
})
