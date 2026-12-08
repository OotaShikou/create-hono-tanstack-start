import { hc, type ClientRequestOptions } from 'hono/client'
import type { AppType } from '@app/api'
import { API_PORT } from '@app/api/limits'
import { rpcMessage } from './rpcError'

export type RpcClient = ReturnType<typeof hc<AppType>>

export const DEFAULT_API_URL = `http://localhost:${API_PORT}`

const fetchOrNetworkError: typeof fetch = (input, init) =>
  fetch(input, init).catch((error: unknown) => {
    throw error instanceof TypeError ? rpcMessage('network') : error
  })

const INIT = { init: { credentials: 'include' }, fetch: fetchOrNetworkError } as const

let client = hc<AppType>(DEFAULT_API_URL, INIT)

export function configureRpc(url: string, options?: ClientRequestOptions) {
  client = hc<AppType>(url, { ...INIT, ...options })
}

export function getRpcClient() {
  return client
}
