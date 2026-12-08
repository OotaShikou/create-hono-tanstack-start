import { Container } from '@inferdi/inferdi'
import { createAuth } from './auth'
import type { Bindings } from './bindings'
import { noteModel } from './models/note'

const root = new Container()
  .declareScopeInputs<{ env: Bindings }>()
  .registerFactory('db', (c) => c.get('env').db, ['env'], 'scoped')
  .registerFactory('auth', (c) => createAuth(c.get('env')), ['env'], 'scoped')
  .registerFactory('notes', (c) => noteModel(c.get('db')), ['db'], 'scoped')

export const openScope = (env: Bindings) => root.createScope({ env })

export type Scope = ReturnType<typeof openScope>

export type DiEnv = { Bindings: Bindings; Variables: { di: Scope } }
