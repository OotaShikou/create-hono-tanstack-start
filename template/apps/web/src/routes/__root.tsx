import type { ReactNode } from 'react'
import {
  ClientOnly,
  HeadContent,
  Scripts,
  createRootRouteWithContext,
  useRouter,
} from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import type { I18n } from '@app/i18n'
import geistCss from '@fontsource-variable/geist/index.css?url'
import geistMonoCss from '@fontsource-variable/geist-mono/index.css?url'
import appCss from '@/styles/globals.css?url'
import { API_URL } from '@/lib/api-url'
import { APP_MARK_HREF } from '@/lib/app-mark'
import { APP_TITLE } from '@/lib/app-title'
import { useDocumentTitle } from '@/lib/document-title'
import { THEME_BOOTSTRAP } from '@/lib/theme'
import { CenterScreen } from '@/components/center-screen'
import { Button } from '@/components/ui/button'
import { AppToaster } from '@/components/app-toaster'

const apiOrigin = API_URL && new URL(API_URL).origin

const contentSecurityPolicy = (nonce = '') =>
  [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}'`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "media-src 'self' data:",
    "font-src 'self' data:",
    `connect-src 'self' ${apiOrigin}${import.meta.env.DEV ? ' ws: http://localhost:*' : ''}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ')

export const Route = createRootRouteWithContext<{ i18n: I18n }>()({
  headers: ({ ssr }) => ({
    Vary: 'Accept-Language',
    'Content-Security-Policy': contentSecurityPolicy(ssr?.nonce),
    'X-Frame-Options': 'DENY',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  }),
  head: ({ match }) => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: APP_TITLE },
      {
        name: 'description',
        content: match.context.i18n.t('home.description', { name: APP_TITLE }),
      },
    ],
    links: [
      { rel: 'stylesheet', href: geistCss },
      { rel: 'stylesheet', href: geistMonoCss },
      { rel: 'stylesheet', href: appCss },
      { rel: 'icon', type: 'image/svg+xml', href: APP_MARK_HREF },
    ],
  }),
  notFoundComponent: NotFound,
  shellComponent: RootDocument,
})

function NotFound() {
  const { t } = useTranslation()
  useDocumentTitle(t('common.notFoundTitle'))
  return (
    <ClientOnly>
      <CenterScreen testId="not-found-page">
        <p className="text-4xl font-bold">404</p>
        <p className="text-sm text-muted-foreground">{t('common.notFoundTitle')}</p>
        <Button asChild variant="link">
          <a href="/" data-testid="not-found-home">
            {t('common.backHome')}
          </a>
        </Button>
      </CenterScreen>
    </ClientOnly>
  )
}

function RootDocument({ children }: { children: ReactNode }) {
  const { nonce } = useRouter().options.ssr ?? {}
  const { i18n } = useTranslation()
  return (
    <html lang={i18n.language} className="scheme-light dark:scheme-dark" suppressHydrationWarning>
      <head>
        <HeadContent />
        <script
          nonce={nonce}
          suppressHydrationWarning
          dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP }}
        />
      </head>
      <body className="wrap-anywhere [word-break:auto-phrase] antialiased">
        {children}
        <AppToaster />
        <Scripts />
      </body>
    </html>
  )
}
