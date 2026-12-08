import { useEffect, useEffectEvent, useState } from 'react'
import { FieldErrors } from '@app/rpc'

type Shown = FieldErrors['errors'][number]

export const focusField = (id: string) => document.getElementById(id)?.focus()

const shownOf = (error: Error | null): Shown[] => {
  if (error === null) return []
  return error instanceof FieldErrors ? error.errors : [{ field: null, message: error.message }]
}

export function useFormError(
  mutation: { error: Error | null; reset: () => void },
  idOf: (field: string) => string,
) {
  const [local, setLocal] = useState<Shown[]>([])
  const { error } = mutation
  const shown = local.length > 0 ? local : shownOf(error)
  const focusFirst = (list: Shown[]) => {
    const first = list.find(({ field }) => field !== null)
    if (first?.field) focusField(idOf(first.field))
  }
  const focusServerErrors = useEffectEvent((list: Shown[]) => focusFirst(list))

  useEffect(() => {
    if (error instanceof FieldErrors) focusServerErrors(error.errors)
  }, [error])

  const failAll = (list: Shown[]) => {
    setLocal(list)
    focusFirst(list)
  }

  return {
    errorOf: (field: string) => shown.find((entry) => entry.field === field)?.message ?? null,
    formError: shown.find((entry) => entry.field === null)?.message ?? null,
    failAll,
    fail: (field: string | null, message: string) => failAll([{ field, message }]),
    clear: () => {
      setLocal([])
      mutation.reset()
    },
  }
}
