import { useEffect } from 'react'
import { Outlet, createFileRoute, useNavigate } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { clearRpcCache, sessionFailure } from '@app/rpc'
import { authClient } from '@/lib/auth-client'
import { PAGE_WIDTH } from '@/lib/layout'
import { cn } from '@/lib/utils'
import { AppHeader } from '@/components/app-header'
import { CenterScreen, LoadingScreen } from '@/components/center-screen'
import { LoadError } from '@/components/load-error'

export const Route = createFileRoute('/_app')({
  ssr: false,
  component: AppLayout,
})

function AppLayout() {
  const { t } = useTranslation()
  const { data: session, error, isPending, refetch } = authClient.useSession()
  const navigate = useNavigate()
  const loggedOut = !isPending && !session && (error === null || error.status === 401)

  useEffect(() => {
    if (!loggedOut) return
    clearRpcCache()
    navigate({ to: '/login', replace: true })
  }, [loggedOut, navigate])

  if (isPending) return <LoadingScreen label={t('auth.checkingSession')} />

  if (!session)
    return loggedOut ? null : (
      <CenterScreen testId="session-error-page">
        <LoadError error={sessionFailure(error)} onRetry={refetch} testId="session-error" />
      </CenterScreen>
    )

  return (
    <div className="flex min-h-svh flex-col" data-testid="app-shell">
      <AppHeader user={session.user} />
      <main className={cn(PAGE_WIDTH, 'flex flex-1 flex-col items-center px-4 py-12 sm:py-20')}>
        <Outlet />
      </main>
    </div>
  )
}
