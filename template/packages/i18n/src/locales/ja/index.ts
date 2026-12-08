import { auth } from './auth'
import { common } from './common'
import { home } from './home'
import { notes } from './notes'
import { rpc } from './rpc'

export const ja = {
  auth,
  common,
  home,
  notes,
  rpc,
} as const
