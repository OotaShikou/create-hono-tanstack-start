import type { createAuthClient } from 'better-auth/react'
import { PASSWORD_MIN } from '@app/api/limits'
import { t } from '@app/i18n'
import { FieldErrors } from '../../rpcError'

export type AuthClient = Pick<ReturnType<typeof createAuthClient>, 'signIn' | 'signUp' | 'signOut'>

const fieldError = (field: string, message: string) => new FieldErrors([{ field, message }])

const invalidEmail = () => fieldError('email', t('auth.invalidEmail'))

const SIGN_IN_ERRORS: Record<string, () => Error> = {
  INVALID_EMAIL: invalidEmail,
  VALIDATION_ERROR: invalidEmail,
  INVALID_EMAIL_OR_PASSWORD: () => new Error(t('auth.invalidCredentials')),
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: () => fieldError('email', t('auth.emailTaken')),
  PASSWORD_TOO_SHORT: () =>
    fieldError('password', t('auth.passwordTooShort', { min: PASSWORD_MIN })),
}

export const failureOf = async (
  call: () => Promise<{ error: { code?: string } | null }>,
  failed: string,
): Promise<Error | null> => {
  try {
    const { error } = await call()
    return error ? (SIGN_IN_ERRORS[error.code ?? '']?.() ?? new Error(failed)) : null
  } catch {
    return new Error(t('auth.unreachable'))
  }
}

export const sessionFailure = (error: { status?: number } | null) =>
  error?.status === undefined ? t('rpc.network') : t('rpc.server', { status: error.status })

export const signInWithEmail = (client: AuthClient, email: string, password: string) =>
  failureOf(() => client.signIn.email({ email, password }), t('auth.signInFailed'))

export const signUpWithEmail = (client: AuthClient, email: string, password: string) =>
  failureOf(
    () => client.signUp.email({ email, password, name: email.split('@')[0] ?? email }),
    t('auth.signInFailed'),
  )

export const signOut = async (client: AuthClient) =>
  (await failureOf(() => client.signOut(), t('auth.signOutFailed')))?.message ?? null
