import { createFileRoute } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { useHello } from '@app/rpc'
import { titleMeta } from '@/lib/app-title'
import { Loading } from '@/components/center-screen'
import { ErrorText } from '@/components/error-text'
import { Notes } from '@/components/notes'

export const Route = createFileRoute('/_app/')({
  ssr: false,
  head: ({ match }) => titleMeta(match.context.i18n.t('notes.title')),
  component: Home,
})

function Greeting() {
  const { t } = useTranslation()
  const { hello, error } = useHello()
  if (error) return <ErrorText testId="home-error">{error}</ErrorText>
  if (!hello) return <Loading label={t('common.loading')} />
  return (
    <h1 className="text-2xl font-semibold tracking-tight" data-testid="home-hello">
      {hello.message}
    </h1>
  )
}

function Home() {
  return (
    <div className="flex w-full flex-col gap-8" data-testid="home-page">
      <Greeting />
      <Notes />
    </div>
  )
}
