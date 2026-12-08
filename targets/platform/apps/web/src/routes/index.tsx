import { createFileRoute } from '@tanstack/react-router'
import { LandingPage } from '@/components/landing-page'
import { APP_TITLE } from '@/lib/app-title'
import { originOfRequest } from '@/lib/origin'
import { RETURNING_BOOTSTRAP } from '@/lib/returning'
import landingCss from '@/styles/landing.css?url'

export const Route = createFileRoute('/')({
  beforeLoad: () => ({ origin: originOfRequest() }),
  head: ({ match }) => {
    const { t } = match.context.i18n
    const title = t('landing.meta.title', { app: APP_TITLE })
    const description = t('landing.meta.description')
    return {
      meta: [
        { title },
        { name: 'description', content: description },
        { property: 'og:type', content: 'website' },
        { property: 'og:site_name', content: APP_TITLE },
        { property: 'og:title', content: title },
        { property: 'og:description', content: description },
        { name: 'twitter:card', content: 'summary' },
      ],
      links: [{ rel: 'stylesheet', href: landingCss }],
      scripts: [{ children: RETURNING_BOOTSTRAP }],
    }
  },
  component: LandingPage,
})
