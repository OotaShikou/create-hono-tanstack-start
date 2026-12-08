import { useMutation } from '@tanstack/react-query'
import type { InferRequestType } from 'hono/client'
import { NOTE_BODY_MAX, NOTE_ERRORS } from '@app/api/limits'
import { t } from '@app/i18n'
import { getRpcClient, type RpcClient } from '../../client'
import { INLINE_ERROR } from '../../query'
import { validationError } from '../../rpcError'
import { noteLimitText, useMe } from '../me/useMe'
import { usePlans } from '../plans/usePlans'
import { invalidateNotes } from './useNotes'

type AddNoteInput = InferRequestType<RpcClient['api']['notes']['$post']>['json']

const ADD_NOTE_ERRORS: Record<string, () => string> = {
  [NOTE_ERRORS.empty]: () => t('notes.bodyEmpty'),
  [NOTE_ERRORS.tooLong]: () => t('notes.bodyTooLong', { max: NOTE_BODY_MAX }),
}

export function useAddNote() {
  const { me } = useMe()
  const { paidOpen } = usePlans()
  return useMutation({
    mutationFn: async (input: AddNoteInput) => {
      const res = await getRpcClient().api.notes.$post({ json: input })
      if (res.status === 201) return res.json()
      if (res.status === 409 && me) throw new Error(noteLimitText(me, paidOpen))
      throw await validationError(res, 'addNote', ADD_NOTE_ERRORS)
    },
    meta: INLINE_ERROR,
    onSettled: invalidateNotes,
  })
}
