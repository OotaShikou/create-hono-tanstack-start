import { getLocales } from 'expo-localization'
import { initReactI18next } from 'react-i18next'
import { i18n, initI18n, resolveLocale } from '@app/i18n'

i18n.use(initReactI18next)
initI18n(
  resolveLocale(
    null,
    getLocales().map((locale) => locale.languageTag),
  ),
)
