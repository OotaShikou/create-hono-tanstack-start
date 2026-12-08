import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { sessionFlagOf } from '@/lib/flag'
import { notify } from '@/lib/notify'

export const signedOut = sessionFlagOf('signed-out')

export function useAnnounceSignedOut(loggedOut: boolean) {
  const { t } = useTranslation()
  useEffect(() => {
    if (!loggedOut || !signedOut.isSet()) return
    signedOut.clear()
    notify.success(t('auth.signedOut'))
  }, [loggedOut, t])
}
