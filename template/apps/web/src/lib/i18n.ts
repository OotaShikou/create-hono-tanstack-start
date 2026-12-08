import { initReactI18next } from 'react-i18next'
import { i18n, initI18n, resolveLocale } from '@app/i18n'

const onClient = typeof document !== 'undefined'
const locale = resolveLocale(
  onClient ? document.documentElement.lang : null,
  onClient ? navigator.languages : [],
)

i18n.use(initReactI18next)
initI18n(locale)
