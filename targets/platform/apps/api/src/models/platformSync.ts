import type { Db } from '../db'
import { platformSync } from '../db/schema/platformSync'

const DELETED_USERS = 'deleted-users'

export const readDeletedUsersSince = async (db: Db) =>
  (await db.query.platformSync.findFirst({ where: { name: DELETED_USERS } }))?.since ?? 0

export const saveDeletedUsersSince = (db: Db, since: number) =>
  db
    .insert(platformSync)
    .values({ name: DELETED_USERS, since })
    .onConflictDoUpdate({ target: platformSync.name, set: { since } })
