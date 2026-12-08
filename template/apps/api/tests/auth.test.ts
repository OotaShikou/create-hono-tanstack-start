import { expect, test } from 'vitest'
import { PASSWORD_MIN } from '../src/limits'
import { PASSWORD, signIn, signUp } from './accounts'
import { env } from './env'

const COOKIE_PREFIX = 'my-app.'

const PUBLISHED = {
  ...env,
  BETTER_AUTH_URL: 'https://app.example.com',
  CLIENT_IP_HEADER: 'x-client-ip',
}

const refusal = async (response: Response) => ({
  status: response.status,
  body: await response.json(),
})

const refused = (status: number, code: string) => ({ status, body: { code } })

test('作ったアカウントは、同じパスワードならログインでき、違うと断られる', async () => {
  expect((await signUp('login@example.com')).status).toBe(200)
  expect((await signIn('login@example.com')).status).toBe(200)
  const wrong = await signIn('login@example.com', { password: `${PASSWORD}x` })
  expect(await refusal(wrong)).toMatchObject(refused(401, 'INVALID_EMAIL_OR_PASSWORD'))
})

test('同じメールアドレスでは、アカウントを 2 度作れない', async () => {
  expect((await signUp('twice@example.com')).status).toBe(200)
  const again = await signUp('twice@example.com')
  expect(await refusal(again)).toMatchObject(refused(422, 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL'))
})

test('短いパスワードと、形の違うメールアドレスは断る', async () => {
  const short = await signUp('short@example.com', { password: 'x'.repeat(PASSWORD_MIN - 1) })
  expect(await refusal(short)).toMatchObject(refused(400, 'PASSWORD_TOO_SHORT'))
  const malformedSignUp = await signUp('not-an-email')
  expect(await refusal(malformedSignUp)).toMatchObject(refused(400, 'VALIDATION_ERROR'))
  const malformedSignIn = await signIn('not-an-email')
  expect(await refusal(malformedSignIn)).toMatchObject(refused(400, 'INVALID_EMAIL'))
})

test('公開したサーバは、同じ IP からのログインの試行を、続けては通さない', async () => {
  const attemptFrom = async (ip: string) => {
    const response = await signIn('nobody@example.com', {
      headers: { 'x-client-ip': ip },
      bindings: PUBLISHED,
    })
    return response.status
  }
  const statuses = [
    await attemptFrom('203.0.113.1'),
    await attemptFrom('203.0.113.1'),
    await attemptFrom('203.0.113.1'),
    await attemptFrom('203.0.113.1'),
  ]
  expect(statuses).toEqual([401, 401, 401, 429])
  expect(await env.db.query.rateLimit.findMany()).toMatchObject([{ count: 3 }])
  expect(await attemptFrom('203.0.113.2')).toBe(401)
})

test('ログインの Cookie の名前は、プロジェクトの名前で始まる（同じ PC の別のアプリとぶつからない）', async () => {
  const account = await signUp('cookie@example.com')
  const names = account.headers.getSetCookie().map((value) => value.split('=')[0])
  expect(names.length).toBeGreaterThan(0)
  for (const name of names) expect(name?.startsWith(COOKIE_PREFIX)).toBe(true)
})
