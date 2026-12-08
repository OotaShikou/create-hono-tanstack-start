import { useQuery } from '@tanstack/react-query'
import { getRpcClient } from '../../client'
import { rpcError } from '../../rpcError'

const SIGN_IN_OPTIONS_KEY = ['signInOptions'] as const

export const SOCIAL_PROVIDERS = ['google', 'github'] as const

export type SocialProvider = (typeof SOCIAL_PROVIDERS)[number]

const fetchSignInOptions = async () => {
  const res = await getRpcClient().api['sign-in-options'].$get()
  if (res.status !== 200) throw rpcError('fetchSignInOptions', res.status)
  return res.json()
}

export function useSignInOptions() {
  const { data, error, isLoading, refetch } = useQuery({
    queryKey: SIGN_IN_OPTIONS_KEY,
    queryFn: fetchSignInOptions,
  })
  return { options: data ?? null, error: error?.message ?? null, isLoading, refetch }
}
