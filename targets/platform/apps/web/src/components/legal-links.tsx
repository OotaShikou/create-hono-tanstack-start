import { useTranslation } from 'react-i18next'
import { LEGAL_PAGES, legalUrl } from '@/lib/platform'

const LEGAL_LINK =
  'inline-flex tap-target py-2 text-muted-foreground underline-offset-4 hover:text-foreground hover:underline'

export function LegalLinks({ testId }: { testId: string }) {
  const { t } = useTranslation()
  return (
    <nav
      aria-label={t('landing.footer.legal.nav')}
      className="flex flex-wrap justify-center gap-x-6 text-xs"
      data-testid={testId}
    >
      {LEGAL_PAGES.map((page) => (
        <a
          key={page}
          href={legalUrl(page)}
          className={LEGAL_LINK}
          data-testid={`${testId}-${page}`}
        >
          {t(`landing.footer.legal.${page}`)}
        </a>
      ))}
    </nav>
  )
}
