import type { ReactNode } from 'react'
import { ArrowRightIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { NOTE_LIMITS, usePlans } from '@app/rpc'
import { PRICING_URL } from '@/lib/platform'
import { TEXT_LINK } from '@/lib/text-link'
import { cn } from '@/lib/utils'

type Plan = keyof typeof NOTE_LIMITS

const PRICE_SLOT = 'flex min-h-14 flex-col items-center sm:min-h-15'

const PRICE_TEXT = 'text-3xl font-semibold tracking-tight sm:text-4xl'

function FreePrice() {
  const { t } = useTranslation()
  return (
    <div className={PRICE_SLOT}>
      <p className={PRICE_TEXT}>{t('landing.pricing.free.price')}</p>
    </div>
  )
}

function PaidPrice({ plan }: { plan: Exclude<Plan, 'free'> }) {
  const { t, i18n } = useTranslation()
  const { plans, isLoading } = usePlans()
  const price = plans?.prices[plan]
  return (
    <div className={PRICE_SLOT} aria-busy={isLoading} data-testid={`landing-pricing-${plan}-price`}>
      {plans && price !== undefined && (
        <>
          <p className={PRICE_TEXT}>
            {t('landing.pricing.amount', { price: price.toLocaleString(i18n.language) })}
          </p>
          <p className="text-sm text-muted-foreground">{t(`landing.pricing.tax.${plans.tax}`)}</p>
        </>
      )}
      {(!plans || price === undefined) && !isLoading && (
        <p
          className="text-sm text-muted-foreground"
          data-testid={`landing-pricing-${plan}-unknown`}
        >
          {t('landing.pricing.unknown')}
        </p>
      )}
    </div>
  )
}

function PlanItem({ plan, price }: { plan: Plan; price: ReactNode }) {
  const { t } = useTranslation()
  return (
    <li
      className="flex flex-col items-center gap-2 px-4 py-6 text-center md:px-8"
      data-testid={`landing-pricing-${plan}`}
    >
      <h3 className="text-base font-semibold">{t(`landing.pricing.${plan}.name`)}</h3>
      {price}
      <p className="text-sm text-muted-foreground">
        {t('landing.pricing.size', { max: NOTE_LIMITS[plan] })}
      </p>
    </li>
  )
}

export function LandingPricing() {
  const { t } = useTranslation()
  const { plans, paidOpen } = usePlans()
  const hasLight = plans?.plans.includes('light')
  return (
    <section className="px-4 pb-20 sm:px-6 sm:pb-28" data-testid="landing-pricing">
      <div className="mx-auto flex w-full max-w-4xl flex-col items-center gap-6">
        <h2 className="text-2xl font-semibold tracking-tight">{t('landing.pricing.title')}</h2>
        <ul
          className={cn(
            'grid w-full grid-cols-1 divide-y border-y md:divide-x md:divide-y-0',
            hasLight ? 'md:grid-cols-3' : 'md:grid-cols-2',
          )}
        >
          <PlanItem plan="free" price={<FreePrice />} />
          {hasLight && <PlanItem plan="light" price={<PaidPrice plan="light" />} />}
          <PlanItem plan="standard" price={<PaidPrice plan="standard" />} />
        </ul>
        {plans && !paidOpen && (
          <p className="text-sm text-muted-foreground" data-testid="landing-pricing-closed">
            {t('landing.pricing.closed')}
          </p>
        )}
        <a
          href={PRICING_URL}
          className={cn(TEXT_LINK, 'items-center gap-1 text-sm')}
          data-testid="landing-pricing-link"
        >
          {t('landing.pricing.see')}
          <ArrowRightIcon className="size-4" aria-hidden />
        </a>
      </div>
    </section>
  )
}
