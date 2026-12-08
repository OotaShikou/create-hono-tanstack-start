import { useQuery } from '@tanstack/react-query'
import { PLANS_CACHE_MS } from '@app/api/limits'
import { getRpcClient } from '../../client'
import { rpcError } from '../../rpcError'

const PLANS_KEY = ['plans'] as const

const fetchPlans = async () => {
  const res = await getRpcClient().api.plans.$get()
  if (res.status !== 200) throw rpcError('fetchPlans', res.status)
  return res.json()
}

export function usePlans() {
  const { data, isLoading } = useQuery({
    queryKey: PLANS_KEY,
    queryFn: fetchPlans,
    staleTime: PLANS_CACHE_MS,
    retry: false,
  })
  return { plans: data ?? null, paidOpen: data?.open === true, isLoading }
}
