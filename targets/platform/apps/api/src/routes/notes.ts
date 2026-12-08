import { Hono } from 'hono'
import { zValidator } from '@hono/zod-validator'
import { z } from 'zod'
import { NOTE_BODY_MAX, NOTE_ERRORS, NOTE_LIMITS } from '../limits'
import { noteResource } from '../resources/note'
import { requireUser, type UserEnv } from '../user'
import { badInput } from './schemas'

const createNoteSchema = z.strictObject({
  body: z.string().trim().min(1, NOTE_ERRORS.empty).max(NOTE_BODY_MAX, NOTE_ERRORS.tooLong),
})

export const notesRoute = new Hono<UserEnv>()
  .use('*', requireUser)
  .get('/', async (c) =>
    c.json({ notes: (await c.var.di.get('notes').list(c.var.user.id)).map(noteResource) }, 200),
  )
  .post('/', zValidator('json', createNoteSchema, badInput), async (c) => {
    const note = await c.var.di
      .get('notes')
      .create(c.var.user.id, c.req.valid('json').body, NOTE_LIMITS[c.var.plan])
    if (!note) return c.json({ error: NOTE_ERRORS.limit }, 409)
    return c.json({ note: noteResource(note) }, 201)
  })
  .delete('/:id', async (c) => {
    if (!(await c.var.di.get('notes').remove(c.req.param('id'), c.var.user.id)))
      return c.json({ error: 'note not found' }, 404)
    return c.body(null, 204)
  })
