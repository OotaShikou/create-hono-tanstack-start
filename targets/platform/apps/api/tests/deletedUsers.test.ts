import { like } from 'drizzle-orm'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { openScope } from '../src/container'
import { notes } from '../src/db/schema/notes'
import { platformSync } from '../src/db/schema/platformSync'
import { removeDeletedUsers } from '../src/deletedUsers'
import { DELETED_USERS_PAGE, DELETED_USERS_REWIND_MS } from '../src/limits'
import { apiOf } from './accounts'
import { env } from './env'

const platformAnswering = (...answers: (Response | Error)[]) => {
  const queue = [...answers]
  const asked: { url: string; authorization: string | null }[] = []
  return {
    asked,
    env: {
      ...env,
      PLATFORM: {
        fetch: async (request: Request) => {
          const { pathname, search } = new URL(request.url)
          asked.push({
            url: `${pathname}${search}`,
            authorization: request.headers.get('authorization'),
          })
          const next = queue.shift()
          if (next instanceof Error) throw next
          return next ?? Response.json({ users: [] })
        },
      },
    },
  }
}

const notesOf = async (email: string) => (await apiOf(email).notes.$get()).json()

beforeEach(() => env.db.delete(platformSync))

afterEach(() => vi.restoreAllMocks())

test('消された利用者のメモは消え、ほかの人のものは残る。次は、読んだ最後の時刻の少し前から聞く', async () => {
  const gone = apiOf('gone@example.com')
  await gone.notes.$post({ json: { body: '消える' } })
  await apiOf('stays@example.com').notes.$post({ json: { body: '残る' } })

  const platform = platformAnswering(
    Response.json({ users: [{ id: 'user-gone@example.com', deletedAt: 1_000_000 }] }),
  )
  await removeDeletedUsers(openScope(platform.env))
  await removeDeletedUsers(openScope(platform.env))

  expect(await notesOf('gone@example.com')).toEqual({ notes: [] })
  expect((await notesOf('stays@example.com')).notes).toHaveLength(1)
  expect(platform.asked).toEqual([
    { url: '/api/deleted-users?since=0', authorization: 'Bearer test-only-platform-secret' },
    {
      url: `/api/deleted-users?since=${1_000_000 - DELETED_USERS_REWIND_MS}`,
      authorization: 'Bearer test-only-platform-secret',
    },
  ])
})

test('100 人を超える数の人のメモも、まとめて消す（D1 は 1 つの文に渡せる値が 100 個まで）。ほかの人のものは残る', async () => {
  const gone = Array.from({ length: 101 }, (_, index) => `user-chunk-${index}`)
  for (let from = 0; from < gone.length; from += 30)
    await env.db.insert(notes).values(
      gone.slice(from, from + 30).map((createdBy) => ({
        id: crypto.randomUUID(),
        body: 'まとめて',
        createdBy,
      })),
    )
  await apiOf('bystander@example.com').notes.$post({ json: { body: '残る' } })
  const users = gone.map((id, index) => ({ id, deletedAt: 1_000 + index }))

  await removeDeletedUsers(openScope(platformAnswering(Response.json({ users })).env))

  expect(await env.db.$count(notes, like(notes.createdBy, 'user-chunk-%'))).toBe(0)
  expect((await notesOf('bystander@example.com')).notes).toHaveLength(1)
})

test('1 回に返る上限（DELETED_USERS_PAGE）まで返ってきたら、続きを読む', async () => {
  const page = Array.from({ length: DELETED_USERS_PAGE }, (_, index) => ({
    id: `user-${index}`,
    deletedAt: 5_000 + index,
  }))
  const platform = platformAnswering(
    Response.json({ users: page }),
    Response.json({ users: [{ id: 'user-last', deletedAt: 9_000 }] }),
  )
  await removeDeletedUsers(openScope(platform.env))

  expect(platform.asked.map(({ url }) => url)).toEqual([
    '/api/deleted-users?since=0',
    `/api/deleted-users?since=${5_000 + DELETED_USERS_PAGE - 1}`,
  ])
})

test('プラットフォームを呼べなかったときは、何も消さずにログへ残し、読んだ位置も進めない', async () => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
  await apiOf('retry@example.com').notes.$post({ json: { body: '残る' } })
  const platform = platformAnswering(new Response('not found', { status: 404 }))

  await removeDeletedUsers(openScope(platform.env))

  expect(error).toHaveBeenCalledTimes(1)
  expect((await notesOf('retry@example.com')).notes).toHaveLength(1)
  expect(await env.db.query.platformSync.findMany()).toEqual([])
})

test('PLATFORM_SECRET が無いときは、プラットフォームに聞かない', async () => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
  const platform = platformAnswering()
  await removeDeletedUsers(openScope({ ...platform.env, PLATFORM_SECRET: '' }))

  expect(platform.asked).toEqual([])
  expect(error).toHaveBeenCalledTimes(1)
})
