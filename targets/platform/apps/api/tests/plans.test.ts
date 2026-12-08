import { expect, test, vi } from 'vitest'
import app from '../src/index'
import { PLANS_CACHE_MS, PLANS_RETRY_MS } from '../src/limits'
import { plansOf } from '../src/plans'
import { platformClient } from '../src/platform'
import { env } from './env'
import { platformState } from './platform'

test('値段・出しているプラン・申し込みの受け付け（open）は、プラットフォームから読んでログインなしで返す。知らない値は捨て（open は真偽の値だけ。ほかは受け付けていない扱い）、5 分は控え、読めなければ 503（1 分は聞き直さない）', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
  const res = await app.request('/api/plans', {}, env)
  expect(res.status).toBe(200)
  expect(res.headers.get('cache-control')).toBe(`public, max-age=${PLANS_CACHE_MS / 1000}`)
  expect(await res.json()).toEqual({
    open: true,
    plans: ['free', 'light', 'standard'],
    prices: { light: 1480, standard: 4980 },
    tax: 'included',
  })

  const start = Date.now() + 10 * PLANS_CACHE_MS
  platformState.plansAnswer = {
    open: 'yes',
    plans: ['free', 'platinum', 7, null, 'light'],
    prices: { light: '1480', standard: 4980, extra: 1 },
    tax: 'excluded',
  }
  expect(await plansOf(platformClient(env), start)).toEqual({
    open: false,
    plans: ['free', 'light'],
    prices: { standard: 4980 },
    tax: 'excluded',
  })
  const asked = platformState.plansCalls
  await plansOf(platformClient(env), start + PLANS_CACHE_MS - 1)
  expect(platformState.plansCalls).toBe(asked)

  platformState.down = true
  const later = start + PLANS_CACHE_MS
  expect(await plansOf(platformClient(env), later)).toBeNull()
  await plansOf(platformClient(env), later + PLANS_RETRY_MS - 1)
  expect(platformState.plansCalls).toBe(asked + 1)
  const unavailable = await app.request('/api/plans', {}, env)
  expect([unavailable.status, await unavailable.json()]).toEqual([
    503,
    { error: 'plans unavailable' },
  ])
})
