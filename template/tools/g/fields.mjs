import { importFrom } from './code.mjs'

export const KINDS = {
  string: {
    ui: 'Input',
    initial: "''",
    toDraft: (value) => value,
    toInput: (value) => value,
    wrong: (value) => `${value}.trim() === ''`,
    control: ({ name, consts }) =>
      `<Input {...props} value={draft.${name}} maxLength={${consts[0][0]}} onChange={(event) => onChange({ ...draft, ${name}: event.target.value })} />`,
    show: ({ name }, { one }) => `<dd>{${one.name}.${name}}</dd>`,
  },
  text: {
    ui: 'Textarea',
    initial: "''",
    toDraft: (value) => value,
    toInput: (value) => value,
    wrong: (value) => `${value}.trim() === ''`,
    control: ({ name, consts }) =>
      `<Textarea {...props} value={draft.${name}} maxLength={${consts[0][0]}} onChange={(event) => onChange({ ...draft, ${name}: event.target.value })} />`,
    show: ({ name }, { one }) => `<dd className="whitespace-pre-wrap">{${one.name}.${name}}</dd>`,
  },
  integer: {
    ui: 'Input',
    initial: "''",
    toDraft: (value) => `String(${value})`,
    toInput: (value) => `Number(${value})`,
    wrong: (value) => `${value}.trim() === '' || !Number.isInteger(Number(${value}))`,
    control: ({ name, consts }) =>
      `<Input {...props} type="number" inputMode="numeric" step={1} min={${consts[0][0]}} max={${consts[1][0]}} value={draft.${name}} onChange={(event) => onChange({ ...draft, ${name}: event.target.value })} />`,
    show: ({ name }, { one }) => `<dd>{${one.name}.${name}}</dd>`,
  },
  boolean: {
    ui: 'Checkbox',
    initial: 'false',
    toDraft: (value) => value,
    toInput: (value) => value,
    wrong: () => null,
    control: ({ name }) =>
      `<Checkbox {...props} checked={draft.${name}} onCheckedChange={(checked) => onChange({ ...draft, ${name}: checked === true })} />`,
    show: ({ name, kebab }, { one, many }) =>
      `<dd><Checkbox checked={${one.name}.${name}} disabled aria-label={t('${many.name}.${name}Label')} data-testid="${many.kebab}-row-${kebab}" /></dd>`,
  },
}

const importsText = ({ many, fields, consts }) => {
  const ui = [...new Set(fields.map(({ type }) => KINDS[type].ui))].sort()
  const rpc = [...consts.map(([name]) => name), `use${many.Pascal}`]
  return `import { useState } from 'react'
import { useTranslation } from 'react-i18next'
${importFrom(rpc.sort(), '@app/rpc')}import { focusField, useFormError } from '@/lib/form-error'
import { useOnce } from '@/lib/once'
import { FormField } from '@/components/form-field'
${ui.map((name) => `import { ${name} } from '@/components/ui/${name.toLowerCase()}'`).join('\n')}
`
}

const helpersText = ({ one, many, fields }) => {
  const each = (make) => fields.map((field) => `  ${field.name}: ${make(field)},`).join('\n')
  return `export type ${one.Pascal} = ReturnType<typeof use${many.Pascal}>['${many.name}'][number]

export const EMPTY = {
${each(({ type }) => KINDS[type].initial)}
}

type Draft = typeof EMPTY

const kebab = (name: string) => name.replace(/[A-Z]/g, (letter) => '-' + letter.toLowerCase())

const fieldId = (prefix: string, field: string) => prefix + '-field-' + kebab(field)

export const focusFirst = (prefix: string) => focusField(fieldId(prefix, '${fields[0].name}'))

export const draftOf = (${one.name}: ${one.Pascal}): Draft => ({
${each(({ type, name }) => KINDS[type].toDraft(`${one.name}.${name}`))}
})

export const inputOf = (draft: Draft) => ({
${each(({ type, name }) => KINDS[type].toInput(`draft.${name}`))}
})
`
}

const fieldText = ({ one, many }, field) => `function ${one.Pascal}${field.Pascal}Field({
  prefix,
  draft,
  errors,
  onChange,
}: FieldProps) {
  const { t } = useTranslation()
  return (
    <FormField
      id={fieldId(prefix, '${field.name}')}
      label={t('${many.name}.${field.name}Label')}
      error={errors.errorOf('${field.name}')}
    >
      {(props) => ${KINDS[field.type].control(field)}}
    </FormField>
  )
}
`

const fieldsText = (m) => `type FieldProps = {
  prefix: string
  draft: Draft
  errors: ReturnType<typeof useFormError>
  onChange: (next: Draft) => void
}

${m.fields.map((field) => fieldText(m, field)).join('\n')}
export function ${m.one.Pascal}Fields(props: FieldProps) {
  return (
    <>
${m.fields.map((field) => `      <${m.one.Pascal}${field.Pascal}Field {...props} />`).join('\n')}
    </>
  )
}
`

const submitText = (checks) =>
  checks.length === 0
    ? '  const submit = (start: (done: () => void) => void) => once(start)\n'
    : `  const submit = (start: (done: () => void) => void) => {
    const problems = [
${checks.join('\n')}
    ]
    if (problems.length > 0) errors.failAll(problems)
    else once(start)
  }
`

const draftText = ({ many, fields }) => {
  const checked = fields.filter(({ errors }) => errors.length > 0)
  const checks = checked.map(
    ({ name, type, errors }) =>
      `      ...(${KINDS[type].wrong(`draft.${name}`)} ? [{ field: '${name}', message: t('${many.name}.${errors[0][0]}') }] : []),`,
  )
  return `export function useDraft(
  prefix: string,
  mutation: Parameters<typeof useFormError>[0],
  initial: Draft,
) {
${checked.length > 0 ? '  const { t } = useTranslation()\n' : ''}  const once = useOnce()
  const [draft, setDraft] = useState(initial)
  const errors = useFormError(mutation, (field) => fieldId(prefix, field))

  const change = (next: Draft) => {
    errors.clear()
    setDraft(next)
  }

${submitText(checks)}
  return { draft, errors, change, submit }
}
`
}

export const fieldsFileText = (m) =>
  [importsText(m), helpersText(m), fieldsText(m), draftText(m)].join('\n')
