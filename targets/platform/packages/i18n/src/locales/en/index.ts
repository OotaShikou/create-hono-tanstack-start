import type { ja } from '../ja'
import { auth } from './auth'
import { common } from './common'
import { home } from './home'
import { landing } from './landing'
import { notes } from './notes'
import { plan } from './plan'
import { rpc } from './rpc'

type Shape<T> = { [K in keyof T]: T[K] extends string ? string : Shape<T[K]> }

export const en = {
  auth,
  common,
  home,
  landing,
  notes,
  plan,
  rpc,
} as const satisfies Shape<typeof ja>
