import { expect, test, vi } from 'vitest'
import { openScope, type Scope } from '../src/container'
import { createApp } from '../src/index'
import { env } from './env'

const watched = (closeFails = false) => {
  const scopes: Scope[] = []
  const app = createApp((bindings) => {
    const scope = openScope(bindings)
    const dispose = vi.spyOn(scope, 'dispose')
    if (closeFails) dispose.mockRejectedValue(new Error('teardown down'))
    scopes.push(scope)
    return scope
  })
  app.get('/api/boom', () => {
    throw new Error('boom')
  })
  return { app, scopes }
}

test.each([
  ['200 を返すときも', '/api/hello', 200],
  ['見つからなくて 404 を返すときも', '/api/nothing', 404],
  ['ログインが要るルートが 401 を返すときも', '/api/notes', 401],
  ['ハンドラが例外を投げたときも', '/api/boom', 500],
])('スコープは、%s、リクエストごとに 1 回開いて 1 回閉じる', async (_when, path, status) => {
  const logged = vi.spyOn(console, 'error').mockImplementation(() => {})
  const { app, scopes } = watched()

  const res = await app.request(path, {}, env)

  expect(res.status).toBe(status)
  expect(scopes).toHaveLength(1)
  expect(scopes[0]?.dispose).toHaveBeenCalledTimes(1)
  logged.mockRestore()
})

test('閉じるのに失敗しても、応答は壊れず、失敗が記録される', async () => {
  const logged = vi.spyOn(console, 'error').mockImplementation(() => {})
  const { app } = watched(true)

  const res = await app.request('/api/hello', {}, env)

  expect(res.status).toBe(200)
  expect(logged.mock.calls.flat().map(String).join(' ')).toContain('scope dispose failed')
  logged.mockRestore()
})
