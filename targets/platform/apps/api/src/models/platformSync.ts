import type { Db } from '../db'
import { platformSync } from '../db/schema/platformSync'

const DELETED_USERS = 'deleted-users'

export const platformSyncModel = (db: Db) => ({
  readDeletedUsersSince: async () =>
    (await db.query.platformSync.findFirst({ where: { name: DELETED_USERS } }))?.since ?? 0,

  saveDeletedUsersSince: async (since: number) => {
    await db
      .insert(platformSync)
      .values({ name: DELETED_USERS, since })
      .onConflictDoUpdate({ target: platformSync.name, set: { since } })
  },
})
