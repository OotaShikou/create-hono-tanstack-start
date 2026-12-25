import { createFileRoute } from '@tanstack/react-router'
import { titleMeta } from '@/lib/app-title'
import { Notes } from '@/components/notes'

export const Route = createFileRoute('/_app/')({
  ssr: false,
  head: ({ match }) => titleMeta(match.context.i18n.t('notes.title')),
  component: Home,
})

function Home() {
  return (
    <div className="w-full" data-testid="home-page">
      <Notes />
    </div>
  )
}
