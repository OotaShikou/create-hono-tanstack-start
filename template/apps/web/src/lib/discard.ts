import { useEffect, useRef, useState, type FocusEvent, type RefObject } from 'react'
import {
  useRouter,
  type BlockerFn,
  type HistoryLocation,
  type RouterHistory,
} from '@tanstack/react-router'

const FIELD_SELECTOR = 'input:not([type=hidden]), textarea, select'

type Leaving = Parameters<BlockerFn>[0]

const leave = (history: RouterHistory, next: HistoryLocation, action: Leaving['action']) => {
  const unblocked = { ignoreBlocker: true }
  if (action === 'BACK') history.back(unblocked)
  else if (action === 'FORWARD') history.forward(unblocked)
  else if (action === 'REPLACE') history.replace(next.href, next.state, unblocked)
  else history.push(next.href, next.state, unblocked)
}

export function useDiscardGuard() {
  const router = useRouter()
  const dirtyRef = useRef(false)
  const [pending, setPending] = useState<(() => void) | null>(null)
  useEffect(
    () =>
      router.history.block({
        blockerFn: ({ currentLocation, nextLocation, action }) => {
          if (!dirtyRef.current || currentLocation.pathname === nextLocation.pathname) return false
          setPending(() => () => leave(router.history, nextLocation, action))
          return true
        },
        enableBeforeUnload: () => dirtyRef.current,
      }),
    [router],
  )
  return {
    dirtyRef,
    asking: pending !== null,
    ask: (action: () => void) => (dirtyRef.current ? setPending(() => action) : action()),
    discard: () => {
      pending?.()
      setPending(null)
    },
    keep: () => setPending(null),
  }
}

export function useMarkDirty(dirtyRef: RefObject<boolean>, changed: boolean) {
  useEffect(() => {
    dirtyRef.current = changed
    return () => {
      dirtyRef.current = false
    }
  }, [changed, dirtyRef])
}

export function useFieldFocus(formRef: RefObject<HTMLFormElement | null>) {
  const lastRef = useRef<HTMLElement | null>(null)
  const remember = (event: FocusEvent<HTMLFormElement>) => {
    if (event.target instanceof HTMLElement && event.target.matches(FIELD_SELECTOR))
      lastRef.current = event.target
  }
  const restore = () => {
    const last = lastRef.current
    const field = last?.isConnected
      ? last
      : formRef.current?.querySelector<HTMLElement>(FIELD_SELECTOR)
    field?.focus()
  }
  return { remember, restore }
}
