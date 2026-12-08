import { z } from 'zod'
import type { Bindings } from './bindings'
import { DELETED_USERS_CHUNK, DELETED_USERS_PAGE, DELETED_USERS_REWIND_MS } from './limits'
import { logFailure } from './log'
import { deleteUsersNotes } from './models/note'
import { readDeletedUsersSince, saveDeletedUsersSince } from './models/platformSync'
import { platformFetch } from './platform'

const deletedUsersSchema = z.object({
  users: z.array(z.object({ id: z.string(), deletedAt: z.number() })),
})

const removeFrom = async (env: Bindings, since: number): Promise<number> => {
  const res = await platformFetch(env, `/api/deleted-users?since=${since}`, {
    headers: { authorization: `Bearer ${env.PLATFORM_SECRET}` },
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const { users } = deletedUsersSchema.parse(await res.json())
  for (let from = 0; from < users.length; from += DELETED_USERS_CHUNK)
    await deleteUsersNotes(
      env.db,
      users.slice(from, from + DELETED_USERS_CHUNK).map(({ id }) => id),
    )
  const newest = users.at(-1)?.deletedAt ?? since
  return users.length === DELETED_USERS_PAGE && newest > since ? removeFrom(env, newest) : newest
}

export const removeDeletedUsers = async (env: Bindings) => {
  if (!env.PLATFORM_SECRET) {
    logFailure('PLATFORM_SECRET is not set, deleted users skipped')
    return
  }
  try {
    const saved = await readDeletedUsersSince(env.db)
    const newest = await removeFrom(env, Math.max(0, saved - DELETED_USERS_REWIND_MS))
    await saveDeletedUsersSince(env.db, Math.max(saved, newest))
  } catch (error) {
    logFailure('deleted users failed', error)
  }
}
