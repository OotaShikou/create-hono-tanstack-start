import { useTranslation } from 'react-i18next'
import { useStartUrls } from '@/lib/platform'
import { AppBrand } from '@/components/app-brand'
import { Button } from '@/components/ui/button'

export function LandingHeader() {
  const { t } = useTranslation()
  const { login } = useStartUrls()
  return (
    <header className="border-b px-4 sm:px-6" data-testid="landing-header">
      <div className="mx-auto flex h-12 w-full max-w-5xl items-center justify-between gap-3">
        <AppBrand className="min-w-0" />
        <Button asChild variant="ghost" size="sm">
          <a href={login} data-testid="landing-header-login">
            {t('landing.header.login')}
          </a>
        </Button>
      </div>
    </header>
  )
}
