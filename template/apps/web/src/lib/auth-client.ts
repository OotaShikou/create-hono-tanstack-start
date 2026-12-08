import { createAuthClient } from 'better-auth/react'
import { t } from '@app/i18n'
import { failureOf, type SocialProvider } from '@app/rpc'
import { API_URL } from '@/lib/api-url'

export const authClient = createAuthClient({
  baseURL: API_URL || undefined,
  fetchOptions: { credentials: 'include' },
})

export type SessionUser = typeof authClient.$Infer.Session.user

export const signInWithProvider = (provider: SocialProvider, path: string) =>
  failureOf(() => {
    const { origin } = window.location
    return authClient.signIn.social({
      provider,
      callbackURL: `${origin}${path}`,
      errorCallbackURL: `${origin}/login`,
    })
  }, t('auth.signInFailed'))
