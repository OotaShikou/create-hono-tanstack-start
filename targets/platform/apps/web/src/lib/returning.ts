import { flagOf } from '@/lib/flag'

const RETURNING_KEY = 'my-app.returning'

const RETURNING_PATIENCE_MS = 4000

const RETURNING_ATTRIBUTE = 'data-returning'

const returning = flagOf(RETURNING_KEY)

export const markReturning = returning.set

export const clearReturning = returning.clear

export const showLanding = () => document.documentElement.removeAttribute(RETURNING_ATTRIBUTE)

const holdLanding = (key: string, attribute: string, patience: number) => {
  if (location.pathname !== '/') return
  try {
    if (localStorage.getItem(key) === null) return
  } catch {
    return
  }
  const root = document.documentElement
  root.setAttribute(attribute, '')
  setTimeout(() => root.removeAttribute(attribute), patience)
}

export const RETURNING_BOOTSTRAP = `(${holdLanding.toString()})(${JSON.stringify(RETURNING_KEY)},${JSON.stringify(RETURNING_ATTRIBUTE)},${RETURNING_PATIENCE_MS})`
