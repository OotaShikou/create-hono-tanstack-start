import { z } from 'zod'
import { PLANS, PLANS_CACHE_MS, PLANS_RETRY_MS, PLANS_TIMEOUT_MS } from './limits'
import { logFailure } from './log'
import type { PlatformClient } from './platform'

const priceSchema = z.number().int().positive().optional().catch(undefined)

const answerSchema = z.object({
  open: z.boolean().catch(false),
  plans: z.array(z.unknown()).transform((names) => PLANS.filter((plan) => names.includes(plan))),
  prices: z.object({ light: priceSchema, standard: priceSchema }).catch({}),
  tax: z.enum(['included', 'excluded']),
})

type Plans = z.infer<typeof answerSchema>

const askPlatform = async (platform: PlatformClient) => {
  try {
    const res = await platform.fetch('/api/plans', {}, PLANS_TIMEOUT_MS)
    if (res.status !== 200) throw new Error(`HTTP ${res.status}`)
    return answerSchema.parse(await res.json())
  } catch (error) {
    logFailure('platform plans failed', error)
    return null
  }
}

let remembered: { until: number; plans: Plans | null } | undefined

export const plansOf = async (platform: PlatformClient, now: number) => {
  if (remembered && now < remembered.until) return remembered.plans
  const plans = await askPlatform(platform)
  remembered = { until: now + (plans ? PLANS_CACHE_MS : PLANS_RETRY_MS), plans }
  return plans
}
