import { testClient } from 'hono/testing'
import { assert, expect, test } from 'vitest'
import app from '../src/index'
import { NOTE_BODY_MAX, NOTE_ERRORS, NOTE_LIMITS } from '../src/limits'
import { apiOf } from './accounts'
import { env } from './env'

test('ログインなしでは 401', async () => {
  expect((await testClient(app, env).api.notes.$get()).status).toBe(401)
})

test('メモを足し、見て、消す。ほかの人のメモは見えず、消せない', async () => {
  const api = apiOf('notes@example.com')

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

  const other = apiOf('other@example.com')
  expect(await (await other.notes.$get()).json()).toEqual({ notes: [] })
  expect((await other.notes[':id'].$delete({ param: { id: note.id } })).status).toBe(404)

  expect((await api.notes[':id'].$delete({ param: { id: note.id } })).status).toBe(204)
  expect((await api.notes[':id'].$delete({ param: { id: note.id } })).status).toBe(404)
})

test('メモの数の上限は、プランで決まる（無料は超えると 409、スタンダードはもっと足せる）', async () => {
  const free = apiOf('free@example.com', 'free')
  for (let i = 0; i < NOTE_LIMITS.free; i++)
    expect((await free.notes.$post({ json: { body: `メモ ${i}` } })).status).toBe(201)
  const over = await free.notes.$post({ json: { body: '超える' } })
  expect(over.status).toBe(409)
  expect(await over.json()).toEqual({ error: NOTE_ERRORS.limit })

  const standard = apiOf('standard@example.com', 'standard')
  for (let i = 0; i <= NOTE_LIMITS.free; i++)
    expect((await standard.notes.$post({ json: { body: `メモ ${i}` } })).status).toBe(201)
})
