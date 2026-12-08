import { z } from 'zod'
import type { Scope } from './container'
import { DELETED_USERS_CHUNK, DELETED_USERS_PAGE, DELETED_USERS_REWIND_MS } from './limits'
import { logFailure } from './log'

const deletedUsersSchema = z.object({
  users: z.array(z.object({ id: z.string(), deletedAt: z.number() })),
})

const removeFrom = async (scope: Scope, since: number): Promise<number> => {
  const res = await scope.get('platform').fetch(`/api/deleted-users?since=${since}`, {
    headers: { authorization: `Bearer ${scope.get('env').PLATFORM_SECRET}` },
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const { users } = deletedUsersSchema.parse(await res.json())
  for (let from = 0; from < users.length; from += DELETED_USERS_CHUNK)
    await scope
      .get('notes')
      .removeOfUsers(users.slice(from, from + DELETED_USERS_CHUNK).map(({ id }) => id))
  const newest = users.at(-1)?.deletedAt ?? since
  return users.length === DELETED_USERS_PAGE && newest > since ? removeFrom(scope, newest) : newest
}

export const removeDeletedUsers = async (scope: Scope) => {
  if (!scope.get('env').PLATFORM_SECRET) {
    logFailure('PLATFORM_SECRET is not set, deleted users skipped')
    return
  }
  const sync = scope.get('platformSync')
  try {
    const saved = await sync.readDeletedUsersSince()
    const newest = await removeFrom(scope, Math.max(0, saved - DELETED_USERS_REWIND_MS))
    await sync.saveDeletedUsersSince(Math.max(saved, newest))
  } catch (error) {
    logFailure('deleted users failed', error)
  }
}
