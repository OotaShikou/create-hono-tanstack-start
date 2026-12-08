import { useTranslation } from 'react-i18next'
import { StartButton } from '@/components/landing-start-button'
import { Phrases } from '@/components/phrases'

export function LandingHero() {
  const { t } = useTranslation()
  return (
    <section className="px-4 pt-16 pb-20 sm:px-6 sm:pt-24 sm:pb-28" data-testid="landing-hero">
      <div className="mx-auto flex w-full max-w-3xl flex-col items-center gap-6 text-center sm:gap-8">
        <h1
          className="text-3xl leading-snug font-semibold tracking-tight text-balance sm:text-5xl sm:leading-tight"
          data-testid="landing-hero-title"
        >
          <Phrases text={t('landing.hero.title')} />
        </h1>
        <p className="max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
          {t('landing.hero.lead')}
        </p>
        <StartButton testId="landing-hero-start" />
        <p className="text-sm text-muted-foreground">
          {t('landing.hero.note', { platform: t('auth.platformName') })}
        </p>
      </div>
    </section>
  )
}
