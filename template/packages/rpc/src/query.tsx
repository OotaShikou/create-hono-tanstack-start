import type { ReactNode } from 'react'
import { MutationCache, QueryClient, QueryClientProvider } from '@tanstack/react-query'

declare module '@tanstack/react-query' {
  interface Register {
    mutationMeta: { inline?: boolean }
  }
}

export const INLINE_ERROR = { inline: true } as const

type WriteErrorHandler = (error: Error) => void

let reportWriteError: WriteErrorHandler = (error) => console.error(error)

export const setWriteErrorHandler = (next: WriteErrorHandler) => {
  reportWriteError = next
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, refetchOnWindowFocus: false, networkMode: 'always' },
    mutations: { networkMode: 'always' },
  },
  mutationCache: new MutationCache({
    onError: (error, _variables, _context, mutation) => {
      if (!mutation.meta?.inline) reportWriteError(error)
    },
  }),
})

export const clearRpcCache = () => queryClient.clear()

export function RpcProvider({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
}
