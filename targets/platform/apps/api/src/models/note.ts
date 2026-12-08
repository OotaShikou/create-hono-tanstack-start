import { and, eq, inArray } from 'drizzle-orm'
import type { Db } from '../db'
import { notes } from '../db/schema/notes'

export const listNotes = (db: Db, userId: string) =>
  db.query.notes.findMany({
    where: { createdBy: userId },
    orderBy: { createdAt: 'desc', id: 'desc' },
  })

export const createNote = async (db: Db, userId: string, body: string, limit: number) => {
  if ((await db.$count(notes, eq(notes.createdBy, userId))) >= limit) return null
  const [created] = await db
    .insert(notes)
    .values({ id: crypto.randomUUID(), body, createdBy: userId })
    .returning()
  if (!created) throw new Error('note insert returned no row')
  return created
}

export const deleteNote = async (db: Db, id: string, userId: string) => {
  const deleted = await db
    .delete(notes)
    .where(and(eq(notes.id, id), eq(notes.createdBy, userId)))
    .returning({ id: notes.id })
  return deleted.length > 0
}

export const deleteUsersNotes = (db: Db, userIds: string[]) =>
  db.delete(notes).where(inArray(notes.createdBy, userIds))
