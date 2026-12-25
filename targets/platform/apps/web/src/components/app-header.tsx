import { LayoutGridIcon, LogOutIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { Me } from '@app/rpc'
import { PAGE_WIDTH } from '@/lib/layout'
import { ACCOUNT_URL, PLATFORM_HOME_URL, logoutUrl } from '@/lib/platform'
import { clearReturning } from '@/lib/returning'
import { signedOut } from '@/lib/signed-out'
import { cn } from '@/lib/utils'
import { AppBrand } from '@/components/app-brand'
import { Button } from '@/components/ui/button'

const signOut = () => {
  clearReturning()
  signedOut.set()
  window.location.assign(logoutUrl(`${window.location.origin}/`))
}

export function AppHeader({ user }: { user: Me['user'] }) {
  const { t } = useTranslation()
  return (
    <header className="border-b" data-testid="header">
      <div className={cn(PAGE_WIDTH, 'flex h-12 items-center gap-1 px-4')}>
        <Button asChild variant="ghost" size="sm" className="max-sm:size-10 max-sm:px-0">
          <a
            href={PLATFORM_HOME_URL}
            aria-label={t('auth.platformHome')}
            data-testid="header-platform"
          >
            <LayoutGridIcon />
            <span className="max-sm:hidden">{t('auth.platformName')}</span>
          </a>
        </Button>
        <AppBrand className="min-w-0" />
        <span
          className="min-w-0 flex-1 truncate text-right text-sm text-muted-foreground max-sm:hidden"
          data-testid="header-user"
        >
          {user.name}
        </span>
        <Button asChild variant="ghost" size="sm" className="shrink-0 max-sm:ml-auto">
          <a href={ACCOUNT_URL} data-testid="header-account">
            {t('auth.account')}
          </a>
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="shrink-0 max-sm:-mr-3 max-sm:size-10 max-sm:px-0"
          onClick={signOut}
          data-testid="header-sign-out"
        >
          <LogOutIcon />
          <span className="max-sm:sr-only">{t('auth.signOut')}</span>
        </Button>
      </div>
    </header>
  )
}
