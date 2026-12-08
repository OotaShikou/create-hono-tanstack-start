import { createAuthClient } from 'better-auth/react'
import { expoClient } from '@better-auth/expo/client'
import * as SecureStore from 'expo-secure-store'
import { t } from '@app/i18n'
import { failureOf, type SocialProvider } from '@app/rpc'
import { API_URL } from './api-url'

export const authClient = createAuthClient({
  baseURL: API_URL,
  plugins: [
    expoClient({
      storage: SecureStore,
      cookiePrefix: 'my-app',
    }),
  ],
})

export type SessionUser = typeof authClient.$Infer.Session.user

export const signInWithProvider = (provider: SocialProvider) =>
  failureOf(() => authClient.signIn.social({ provider, callbackURL: '/' }), t('auth.signInFailed'))
