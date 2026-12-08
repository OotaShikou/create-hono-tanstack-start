import { useMutation } from '@tanstack/react-query'
import { getRpcClient } from '../../client'
import { INLINE_ERROR } from '../../query'
import { rpcError, rpcMessage } from '../../rpcError'
import { invalidateNotes } from './useNotes'

export function useDeleteNote() {
  return useMutation({
    mutationFn: async (id: string) => {
      const { status } = await getRpcClient().api.notes[':id'].$delete({ param: { id } })
      if (status === 204) return
      if (status === 404) throw rpcMessage('noteNotFound')
      throw rpcError('deleteNote', status)
    },
    meta: INLINE_ERROR,
    onSettled: invalidateNotes,
  })
}
