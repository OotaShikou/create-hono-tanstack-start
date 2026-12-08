import { defineRelations } from 'drizzle-orm'
import * as authSchema from './schema/auth'
import * as notesSchema from './schema/notes'

export const relations = defineRelations({ ...authSchema, ...notesSchema }, (r) => ({
  user: {
    sessions: r.many.session({ from: r.user.id, to: r.session.userId }),
    accounts: r.many.account({ from: r.user.id, to: r.account.userId }),
  },
  session: {
    user: r.one.user({ from: r.session.userId, to: r.user.id }),
  },
  account: {
    user: r.one.user({ from: r.account.userId, to: r.user.id }),
  },
  notes: {
    author: r.one.user({ from: r.notes.createdBy, to: r.user.id, optional: false }),
  },
}))
