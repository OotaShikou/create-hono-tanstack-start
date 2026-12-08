import { useEffect } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { useMe } from '@app/rpc'
import { AFTER_LOGIN_PATH } from '@/lib/platform'
import { clearReturning, showLanding } from '@/lib/returning'
import { useAnnounceSignedOut } from '@/lib/signed-out'

export function useRedirectWhenSignedIn() {
  const navigate = useNavigate()
  const { me, loggedOut, isLoading } = useMe()

  useEffect(() => {
    if (me) {
      navigate({ to: AFTER_LOGIN_PATH, replace: true })
      return
    }
    if (isLoading) return
    if (loggedOut) clearReturning()
    showLanding()
  }, [me, loggedOut, isLoading, navigate])

  useAnnounceSignedOut(loggedOut)
}
