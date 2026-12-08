import { useSyncExternalStore } from 'react'

const NARROW_SCREEN = '(max-width: 639px)'

const subscribe = (notify: () => void) => {
  const list = window.matchMedia(NARROW_SCREEN)
  list.addEventListener('change', notify)
  return () => list.removeEventListener('change', notify)
}

export const useNarrowScreen = () =>
  useSyncExternalStore(
    subscribe,
    () => window.matchMedia(NARROW_SCREEN).matches,
    () => false,
  )
