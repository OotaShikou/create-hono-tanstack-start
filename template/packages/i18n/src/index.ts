import i18next from 'i18next'
import { ja } from './locales/ja'
import { en } from './locales/en'

const LOCALES = ['ja', 'en'] as const

type Locale = (typeof LOCALES)[number]

const resources = {
  ja: { translation: ja },
  en: { translation: en },
} as const

declare module 'i18next' {
  interface CustomTypeOptions {
    resources: (typeof resources)['ja']
    returnNull: false
  }
}

const isLocale = (value: string): value is Locale => (LOCALES as readonly string[]).includes(value)

export const resolveLocale = (
  preferred: string | null | undefined,
  languages: readonly string[],
): Locale => {
  if (preferred && isLocale(preferred)) return preferred
  for (const tag of languages) {
    const primary = tag.toLowerCase().split('-')[0] ?? ''
    if (isLocale(primary)) return primary
  }
  return 'ja'
}

const languagesOf = (acceptLanguage: string) =>
  acceptLanguage
    .split(',')
    .map((entry) => {
      const [tag = '', ...params] = entry.split(';')
      const weight = params.find((param) => param.trim().startsWith('q='))
      return { tag: tag.trim(), q: weight === undefined ? 1 : Number(weight.trim().slice(2)) }
    })
    .filter(({ tag, q }) => tag !== '' && q > 0)
    .sort((a, b) => b.q - a.q)
    .map(({ tag }) => tag)

export const i18n = i18next

export type I18n = typeof i18n

export const i18nOfRequest = (acceptLanguage: string | null | undefined) =>
  i18next.cloneInstance({
    lng: resolveLocale(null, acceptLanguage ? languagesOf(acceptLanguage) : []),
  })

const report = (error: unknown) => console.error(error)

export const initI18n = (lng: Locale) => {
  if (i18next.isInitialized) {
    i18next.changeLanguage(lng).catch(report)
    return
  }
  i18next
    .init({
      lng,
      fallbackLng: 'ja',
      resources,
      returnNull: false,
      interpolation: { escapeValue: false },
    })
    .catch(report)
}

export const t = i18next.t.bind(i18next)

export type Translation = typeof ja
