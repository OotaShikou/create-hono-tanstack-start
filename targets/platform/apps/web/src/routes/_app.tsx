import { useEffect, useState } from 'react'
import { Outlet, createFileRoute } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { useMe } from '@app/rpc'
import { PAGE_WIDTH } from '@/lib/layout'
import { goToLogin, loginTried } from '@/lib/platform'
import { markReturning, showLanding } from '@/lib/returning'
import { cn } from '@/lib/utils'
import { AppHeader } from '@/components/app-header'
import { CenterScreen, LoadingScreen } from '@/components/center-screen'
import { LoadError } from '@/components/load-error'

export const Route = createFileRoute('/_app')({
  ssr: false,
  component: AppLayout,
})

function LoggedOut() {
  const { t } = useTranslation()
  const [cameBackFromLogin] = useState(() => loginTried.isSet())

  useEffect(() => {
    if (!cameBackFromLogin) goToLogin()
  }, [cameBackFromLogin])

  if (!cameBackFromLogin) return <LoadingScreen label={t('auth.movingToLogin')} />
  return (
    <CenterScreen testId="login-stuck-page">
      <LoadError error={t('auth.loginStuck')} onRetry={goToLogin} testId="login-stuck" />
    </CenterScreen>
  )
}

function AppLayout() {
  const { t } = useTranslation()
  const { me, loggedOut, error, isLoading, refetch } = useMe()

  useEffect(() => {
    if (!me) return
    loginTried.clear()
    markReturning()
    showLanding()
  }, [me])

  if (isLoading) return <LoadingScreen label={t('auth.checkingSession')} />

  if (loggedOut) return <LoggedOut />

  if (!me)
    return (
      <CenterScreen testId="session-error-page">
        <LoadError error={error ?? t('rpc.network')} onRetry={refetch} testId="session-error" />
      </CenterScreen>
    )

  return (
    <div className="flex min-h-svh flex-col" data-testid="app-shell">
      <AppHeader user={me.user} />
      <main className={cn(PAGE_WIDTH, 'flex flex-1 flex-col items-center px-4 py-12 sm:py-20')}>
        <Outlet />
      </main>
    </div>
  )
}
