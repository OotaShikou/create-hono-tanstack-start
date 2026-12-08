import { Container } from '@inferdi/inferdi'
import type { Bindings } from './bindings'
import { noteModel } from './models/note'
import { platformSyncModel } from './models/platformSync'
import { platformClient } from './platform'

const root = new Container()
  .declareScopeInputs<{ env: Bindings }>()
  .registerFactory('db', (c) => c.get('env').db, ['env'], 'scoped')
  .registerFactory('platform', (c) => platformClient(c.get('env')), ['env'], 'scoped')
  .registerFactory('notes', (c) => noteModel(c.get('db')), ['db'], 'scoped')
  .registerFactory('platformSync', (c) => platformSyncModel(c.get('db')), ['db'], 'scoped')

export const openScope = (env: Bindings) => root.createScope({ env })

export type Scope = ReturnType<typeof openScope>

export type DiEnv = { Bindings: Bindings; Variables: { di: Scope } }
