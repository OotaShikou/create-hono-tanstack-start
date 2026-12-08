import { expect, test, vi } from 'vitest'
import app from '../src/index'
import { env } from './env'

test('サーバの失敗の記録には、DB に渡した値（利用者が書いた文など）を載せない。応答は 500 の定型だけ', async () => {
  const secret = '山田さんの内緒のメモ'
  const queryError = Object.assign(new Error(`Failed query: insert into notes params: ${secret}`), {
    name: 'DrizzleQueryError',
    cause: new Error('database is down'),
  })
  app.get('/api/failing', () => {
    throw queryError
  })
  const logged = vi.spyOn(console, 'error').mockImplementation(() => {})

  const res = await app.request('/api/failing', {}, env)

  expect(res.status).toBe(500)
  expect(await res.json()).toEqual({ error: 'internal error' })
  const printed = logged.mock.calls.flat().map(String).join(' ')
  expect(printed).not.toContain(secret)
  expect(printed).toContain('database is down')
  logged.mockRestore()
})
