import { createRouter } from '@tanstack/react-router'
import { createIsomorphicFn } from '@tanstack/react-start'
import { getRequestHeader } from '@tanstack/react-start/server'
import { I18nextProvider } from 'react-i18next'
import { i18n, i18nOfRequest } from '@app/i18n'
import { RpcProvider, configureRpc, setWriteErrorHandler } from '@app/rpc'
import { API_URL } from '@/lib/api-url'
import '@/lib/i18n'
import { notify } from '@/lib/notify'
import { routeTree } from './routeTree.gen'

configureRpc(API_URL)

setWriteErrorHandler((error) => notify.error(error.message))

const ssrOptions = createIsomorphicFn().server(() => ({
  nonce: btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16)))),
}))

const i18nForRequest = createIsomorphicFn()
  .server(() => i18nOfRequest(getRequestHeader('accept-language')))
  .client(() => i18n)

export function getRouter() {
  const requestI18n = i18nForRequest()
  return createRouter({
    routeTree,
    context: { i18n: requestI18n },
    defaultPreload: 'intent',
    scrollRestoration: true,
    Wrap: ({ children }) => (
      <I18nextProvider i18n={requestI18n}>
        <RpcProvider>{children}</RpcProvider>
      </I18nextProvider>
    ),
    ssr: ssrOptions(),
  })
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof getRouter>
  }
}
