import { testClient } from 'hono/testing'
import { assert, expect, test } from 'vitest'
import app from '../src/index'
import { NOTE_BODY_MAX, NOTE_ERRORS } from '../src/limits'
import { cookieOf, signUp } from './accounts'
import { env } from './env'

test('ログインなしでは 401', async () => {
  expect((await testClient(app, env).api.notes.$get()).status).toBe(401)
})

test('アカウントを作って、メモを足し、見て、消す', async () => {
  const account = await signUp('notes@example.com')
  expect(account.status).toBe(200)
  const { api } = testClient(app, env, undefined, { headers: { cookie: cookieOf(account) } })

  const created = await api.notes.$post({ json: { body: 'はじめてのメモ' } })
  assert(created.status === 201)
  const { note } = await created.json()
  const listed = await api.notes.$get()
  expect(listed.status).toBe(200)
  expect(await listed.json()).toEqual({ notes: [note] })

  const empty = await api.notes.$post({ json: { body: ' ' } })
  expect(empty.status).toBe(400)
  expect(await empty.json()).toEqual({ errors: [{ field: 'body', error: NOTE_ERRORS.empty }] })
  const long = await api.notes.$post({ json: { body: 'あ'.repeat(NOTE_BODY_MAX + 1) } })
  expect(long.status).toBe(400)
  expect(await long.json()).toEqual({ errors: [{ field: 'body', error: NOTE_ERRORS.tooLong }] })

  expect((await api.notes[':id'].$delete({ param: { id: note.id } })).status).toBe(204)
  expect((await api.notes[':id'].$delete({ param: { id: note.id } })).status).toBe(404)
})
