import { defineRelations } from 'drizzle-orm'
import * as notesSchema from './schema/notes'
import * as platformSyncSchema from './schema/platformSync'

export const relations = defineRelations({ ...notesSchema, ...platformSyncSchema })
