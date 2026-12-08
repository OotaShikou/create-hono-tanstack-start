import { createFileRoute } from '@tanstack/react-router'
import { titleMeta } from '@/lib/app-title'
import { CenterScreen } from '@/components/center-screen'
import { LoginForm } from '@/components/login-form'

export const Route = createFileRoute('/login')({
  ssr: false,
  validateSearch: (search: Record<string, unknown>): { error?: string; mode?: 'signup' } => ({
    error: typeof search.error === 'string' ? search.error : undefined,
    mode: search.mode === 'signup' ? 'signup' : undefined,
  }),
  head: ({ match }) =>
    titleMeta(
      match.context.i18n.t(
        match.search.mode === 'signup' ? 'auth.login.signUp' : 'auth.login.submit',
      ),
    ),
  component: LoginPage,
})

function LoginPage() {
  const { error, mode } = Route.useSearch()
  return (
    <CenterScreen testId="login">
      <LoginForm callbackError={error} signup={mode === 'signup'} />
    </CenterScreen>
  )
}
