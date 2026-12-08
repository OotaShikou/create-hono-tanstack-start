import { useRouteContext } from '@tanstack/react-router'
import { PLATFORM_APP_ID, PLATFORM_WEB_PORT } from '@app/rpc'
import { sessionFlagOf } from '@/lib/flag'

const PLATFORM_URL = (
  import.meta.env.VITE_PLATFORM_URL ?? `http://localhost:${PLATFORM_WEB_PORT}`
).replace(/\/$/, '')

const LOGIN_BOUNCE_MS = 30_000

export const AFTER_LOGIN_PATH = '/notes'

const platformUrl = (path: string, redirect: string, mode?: 'signup') =>
  `${PLATFORM_URL}${path}?${new URLSearchParams(mode ? { mode, redirect } : { redirect })}`

const platformPageUrl = (page: 'account' | 'apps' | 'pricing') =>
  `${PLATFORM_URL}/${page}?from=${PLATFORM_APP_ID}`

export const loginTried = sessionFlagOf('login-tried', LOGIN_BOUNCE_MS)

export const ACCOUNT_URL = platformPageUrl('account')

export const PLATFORM_HOME_URL = platformPageUrl('apps')

export const PRICING_URL = platformPageUrl('pricing')

export const LEGAL_PAGES = ['terms', 'privacy', 'tokushoho'] as const

export const legalUrl = (page: (typeof LEGAL_PAGES)[number]) => `${PLATFORM_URL}/legal/${page}`

export const logoutUrl = (redirect: string) => platformUrl('/logout', redirect)

export const goToLogin = () => {
  loginTried.set()
  window.location.replace(platformUrl('/login', window.location.href))
}

export function useStartUrls() {
  const { origin } = useRouteContext({ from: '/' })
  const redirect = `${origin}${AFTER_LOGIN_PATH}`
  return {
    login: platformUrl('/login', redirect),
    signUp: platformUrl('/login', redirect, 'signup'),
  }
}
