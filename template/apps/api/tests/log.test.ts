import { expect, test, vi } from 'vitest'
import { noteModel } from '../src/models/note'
import { cookieOf, signUp } from './accounts'
import { testApp } from './app'
import { env } from './env'

test('サーバの失敗の記録には、DB に渡した値（利用者が書いた文など）を載せない。応答は 500 の定型だけ', async () => {
  const secret = '山田さんの内緒のメモ'
  const queryError = Object.assign(new Error(`Failed query: insert into notes params: ${secret}`), {
    name: 'DrizzleQueryError',
    cause: new Error('database is down'),
  })
  const downNotes = {
    ...noteModel(env.db),
    list: async (): Promise<never> => {
      throw queryError
    },
  }
  const account = await signUp('down@example.com')
  const logged = vi.spyOn(console, 'error').mockImplementation(() => {})

  const res = await testApp({ notes: downNotes }).request(
    '/api/notes',
    { headers: { cookie: cookieOf(account) } },
    env,
  )

  expect(res.status).toBe(500)
  expect(await res.json()).toEqual({ error: 'internal error' })
  const printed = logged.mock.calls.flat().map(String).join(' ')
  expect(printed).not.toContain(secret)
  expect(printed).toContain('database is down')
  logged.mockRestore()
})
