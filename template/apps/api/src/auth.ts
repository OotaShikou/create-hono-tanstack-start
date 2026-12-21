import { betterAuth } from 'better-auth'
import { expo } from '@better-auth/expo'
import { drizzleAdapter } from '@better-auth/drizzle-adapter/relations-v2'
import { AUTH_DB_PROVIDER } from './db'
import * as authSchema from './db/schema/auth'
import type { Bindings } from './bindings'
import { PASSWORD_MAX, PASSWORD_MIN } from './limits'
import { authUrlOf, isLocal, trustedOrigins } from './origins'

const DAY_SECONDS = 60 * 60 * 24

export const CLOSED_PATHS = [
  '/account-info',
  '/change-email',
  '/change-password',
  '/delete-user',
  '/delete-user/callback',
  '/get-access-token',
  '/link-social',
  '/list-accounts',
  '/list-sessions',
  '/ok',
  '/refresh-token',
  '/request-password-reset',
  '/reset-password',
  '/revoke-other-sessions',
  '/revoke-session',
  '/revoke-sessions',
  '/send-verification-email',
  '/unlink-account',
  '/update-session',
  '/update-user',
  '/verify-email',
  '/verify-password',
]

const SECRET_MISSING =
  'BETTER_AUTH_SECRET が要ります。32 文字以上のランダムな値を、秘密の値として入れてください（手順は README.md）'

const credentials = (clientId?: string, clientSecret?: string) =>
  clientId && clientSecret ? { clientId, clientSecret } : undefined

export const socialProviders = (env: Bindings) => ({
  google: credentials(env.GOOGLE_CLIENT_ID, env.GOOGLE_CLIENT_SECRET),
  github: credentials(env.GITHUB_CLIENT_ID, env.GITHUB_CLIENT_SECRET),
})

export function createAuth(env: Bindings) {
  if (!env.BETTER_AUTH_SECRET) throw new Error(SECRET_MISSING)
  return betterAuth({
    database: drizzleAdapter(env.db, { provider: AUTH_DB_PROVIDER, schema: authSchema }),
    secret: env.BETTER_AUTH_SECRET,
    baseURL: authUrlOf(env),
    basePath: '/api/auth',
    disabledPaths: CLOSED_PATHS,
    account: {
      encryptOAuthTokens: true,
    },
    session: { expiresIn: DAY_SECONDS * 30, updateAge: DAY_SECONDS },
    emailAndPassword: {
      enabled: true,
      minPasswordLength: PASSWORD_MIN,
      maxPasswordLength: PASSWORD_MAX,
    },
    socialProviders: socialProviders(env),
    plugins: [expo()],
    trustedOrigins: trustedOrigins(env),
    rateLimit: {
      enabled: env.CLIENT_IP_HEADER ? !isLocal(env) : undefined,
      storage: 'database',
      customRules: { '/get-session': false },
    },
    advanced: {
      cookiePrefix: 'my-app',
      ipAddress: { ipAddressHeaders: env.CLIENT_IP_HEADER ? [env.CLIENT_IP_HEADER] : undefined },
    },
  })
}
