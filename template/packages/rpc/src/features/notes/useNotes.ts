import { useQuery } from '@tanstack/react-query'
import { getRpcClient } from '../../client'
import { queryClient } from '../../query'
import { rpcError } from '../../rpcError'

const NOTES_KEY = ['notes'] as const

export const invalidateNotes = () => queryClient.invalidateQueries({ queryKey: NOTES_KEY })

const fetchNotes = async () => {
  const res = await getRpcClient().api.notes.$get()
  if (res.status !== 200) throw rpcError('fetchNotes', res.status)
  return (await res.json()).notes
}

export function useNotes() {
  const { data, error, isLoading, refetch } = useQuery({
    queryKey: NOTES_KEY,
    queryFn: fetchNotes,
  })
  const notes = data ?? []
  return {
    notes,
    error: error?.message ?? null,
    isLoading,
    isEmpty: !isLoading && !error && notes.length === 0,
    refetch,
  }
}
