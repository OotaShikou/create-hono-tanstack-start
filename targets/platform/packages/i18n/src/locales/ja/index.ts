import { auth } from './auth'
import { common } from './common'
import { home } from './home'
import { landing } from './landing'
import { notes } from './notes'
import { plan } from './plan'
import { rpc } from './rpc'

export const ja = {
  auth,
  common,
  home,
  landing,
  notes,
  plan,
  rpc,
} as const
