import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { focusField, useFormError } from '@/lib/form-error'
import { useOnce } from '@/lib/once'

type Values = Record<string, string | boolean>

export type Translate = ReturnType<typeof useTranslation>['t']

export const fieldIds = (prefix: string) => (field: string) =>
  `${prefix}-field-${field.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`

export function useDraft<Draft extends Values>(
  idOf: (field: string) => string,
  mutation: Parameters<typeof useFormError>[0] & { isPending: boolean },
  initial: Draft,
  problemsOf: (draft: Draft, t: Translate) => { field: string; message: string }[] = () => [],
) {
  const { t } = useTranslation()
  const once = useOnce()
  const [draft, setDraft] = useState(initial)
  const errors = useFormError(mutation, idOf)

  const change = (next: Draft) => {
    errors.clear()
    setDraft(next)
  }

  return {
    draft,
    errors,
    pending: mutation.isPending,
    edited: JSON.stringify(draft) !== JSON.stringify(initial),
    reset: () => {
      change(initial)
      focusField(idOf(Object.keys(initial)[0] ?? ''))
    },
    submit: (start: (done: () => void) => void) => {
      const problems = problemsOf(draft, t)
      if (problems.length > 0) errors.failAll(problems)
      else once(start)
    },
    field: (name: keyof Draft & string) => ({ id: idOf(name), error: errors.errorOf(name) }),
    text: <Field extends keyof Draft & string>(name: Field) => ({
      value: draft[name],
      onChange: (event: { target: { value: string } }) =>
        change({ ...draft, [name]: event.target.value }),
    }),
    check: <Field extends keyof Draft & string>(name: Field) => ({
      checked: draft[name],
      onCheckedChange: (checked: boolean | 'indeterminate') =>
        change({ ...draft, [name]: checked === true }),
    }),
  }
}

export type DraftState<Draft extends Values> = ReturnType<typeof useDraft<Draft>>
