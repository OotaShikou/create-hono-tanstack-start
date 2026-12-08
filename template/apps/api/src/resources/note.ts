import type { notes } from '../db/schema/notes'

export const noteResource = (row: typeof notes.$inferSelect) => ({
  id: row.id,
  body: row.body,
  createdAt: row.createdAt.getTime(),
})
