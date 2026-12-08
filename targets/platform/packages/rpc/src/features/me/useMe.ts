import { useQuery } from '@tanstack/react-query'
import { t } from '@app/i18n'
import { getRpcClient } from '../../client'
import { rpcError, rpcMessage } from '../../rpcError'

const ME_KEY = ['me'] as const

const fetchMe = async () => {
  const res = await getRpcClient().api.me.$get()
  const status: number = res.status
  if (status === 401) return null
  if (status === 503) throw rpcMessage('platformUnavailable')
  if (status !== 200) throw rpcError('fetchMe', status)
  return res.json()
}

export type Me = NonNullable<Awaited<ReturnType<typeof fetchMe>>>

export const noteLimitText = ({ plan, noteLimit }: Me, paidOpen: boolean) =>
  t(`plan.noteLimit.${paidOpen ? 'open' : 'closed'}.${plan}`, { max: noteLimit })

export function useMe() {
  const { data, error, isLoading, refetch } = useQuery({
    queryKey: ME_KEY,
    queryFn: fetchMe,
    refetchOnWindowFocus: true,
  })
  return {
    me: data ?? null,
    loggedOut: data === null,
    error: error?.message ?? null,
    isLoading,
    refetch,
  }
}
