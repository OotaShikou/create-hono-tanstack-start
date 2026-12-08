import { LogOutIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useSignOut } from '@app/rpc'
import { authClient, type SessionUser } from '@/lib/auth-client'
import { PAGE_WIDTH } from '@/lib/layout'
import { cn } from '@/lib/utils'
import { AppBrand } from '@/components/app-brand'
import { ErrorText } from '@/components/error-text'
import { Button } from '@/components/ui/button'

export function AppHeader({ user }: { user: SessionUser }) {
  const { t } = useTranslation()
  const out = useSignOut(authClient)
  return (
    <header className="border-b" data-testid="header">
      <div className={cn(PAGE_WIDTH, 'px-4')}>
        <div className="flex h-12 items-center justify-between gap-3">
          <AppBrand />
          <div className="flex min-w-0 items-center gap-2">
            <span className="truncate text-sm text-muted-foreground" data-testid="header-user">
              {user.name}
            </span>
            <Button
              variant="ghost"
              size="sm"
              disabled={out.pending}
              onClick={() => out.signOut()}
              data-testid="header-sign-out"
            >
              <LogOutIcon />
              {t('auth.signOut')}
            </Button>
          </div>
        </div>
        {out.error && (
          <ErrorText className="justify-end pb-2" testId="header-error">
            {out.error}
          </ErrorText>
        )}
      </div>
    </header>
  )
}
