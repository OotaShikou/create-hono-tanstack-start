import { useQuery } from '@tanstack/react-query'
import { getRpcClient } from '../../client'
import { rpcError } from '../../rpcError'

const HELLO_KEY = ['hello'] as const

const fetchHello = async () => {
  const res = await getRpcClient().api.hello.$get()
  if (res.status !== 200) throw rpcError('fetchHello', res.status)
  return res.json()
}

export function useHello() {
  const { data, error, isLoading } = useQuery({ queryKey: HELLO_KEY, queryFn: fetchHello })
  return { hello: data ?? null, error: error?.message ?? null, isLoading }
}
