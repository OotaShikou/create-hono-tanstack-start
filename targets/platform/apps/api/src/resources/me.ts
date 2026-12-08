import { NOTE_LIMITS } from '../limits'
import type { UserEnv } from '../user'

type Variables = UserEnv['Variables']

export const meResource = (
  user: Variables['user'],
  plan: Variables['plan'],
  mail: Variables['mail'],
) => ({
  user,
  plan,
  mail,
  noteLimit: NOTE_LIMITS[plan],
})
