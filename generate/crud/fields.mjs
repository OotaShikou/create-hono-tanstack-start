import { importFrom } from '../code.mjs'

export const KINDS = {
  string: {
    ui: 'Input',
    initial: "''",
    toDraft: (value, optional) => (optional ? `${value} ?? ''` : value),
    wrong: (value) => `${value}.trim() === ''`,
    control: ({ name, consts }) =>
      `<Input {...props} {...form.text('${name}')} maxLength={${consts[0][0]}} />`,
    show: ({ name }, { one }) => `<dd>{${one.name}.${name}}</dd>`,
  },
  text: {
    ui: 'Textarea',
    initial: "''",
    toDraft: (value, optional) => (optional ? `${value} ?? ''` : value),
    wrong: (value) => `${value}.trim() === ''`,
    control: ({ name, consts }) =>
      `<Textarea {...props} {...form.text('${name}')} maxLength={${consts[0][0]}} />`,
    show: ({ name }, { one }) => `<dd className="whitespace-pre-wrap">{${one.name}.${name}}</dd>`,
  },
  integer: {
    ui: 'Input',
    initial: "''",
    toDraft: (value, optional) =>
      optional ? `${value} === null ? '' : String(${value})` : `String(${value})`,
    toInput: (value, optional) =>
      optional ? `${value}.trim() === '' ? null : Number(${value})` : `Number(${value})`,
    wrong: (value, optional) =>
      optional
        ? `${value}.trim() !== '' && !Number.isInteger(Number(${value}))`
        : `${value}.trim() === '' || !Number.isInteger(Number(${value}))`,
    control: ({ name, consts }) =>
      `<Input {...props} {...form.text('${name}')} type="number" inputMode="numeric" step={1} min={${consts[0][0]}} max={${consts[1][0]}} />`,
    show: ({ name }, { one }) => `<dd>{${one.name}.${name}}</dd>`,
  },
  boolean: {
    ui: 'Checkbox',
    initial: 'false',
    toDraft: (value) => value,
    wrong: () => null,
    control: ({ name }) => `<Checkbox {...props} {...form.check('${name}')} />`,
    show: ({ name, kebab }, { one, many }) =>
      `<dd><Checkbox checked={${one.name}.${name}} disabled aria-label={t('${many.name}.${name}Label')} data-testid="${many.kebab}-row-${kebab}" /></dd>`,
  },
}

export const checkedFields = ({ fields }) =>
  fields.filter(({ errors }) => errors.some(([key]) => !key.endsWith('TooLong')))

export const needsInput = ({ fields }) => fields.some(({ type }) => 'toInput' in KINDS[type])

const importsText = (m) => {
  const ui = [...new Set(m.fields.map(({ type }) => KINDS[type].ui))].sort()
  const rpc = [...m.consts.map(([name]) => name), `use${m.many.Pascal}`].sort()
  const lib = ['DraftState', ...(checkedFields(m).length > 0 ? ['Translate'] : [])]
  return `import { useTranslation } from 'react-i18next'
${importFrom(rpc, '@app/rpc')}import type { ${lib.join(', ')} } from '@/lib/draft'
import { FormField } from '@/components/form-field'
${ui.map((name) => `import { ${name} } from '@/components/ui/${name.toLowerCase()}'`).join('\n')}
`
}

const inputText = ({ one, fields }) => `
export const inputOf${one.Pascal} = (draft: ${one.Pascal}Draft) => ({
${fields
  .map(
    ({ type, name, optional }) =>
      `  ${name}: ${KINDS[type].toInput?.(`draft.${name}`, optional) ?? `draft.${name}`},`,
  )
  .join('\n')}
})
`

const helpersText = (m) => {
  const { one, many, fields } = m
  const each = (make) => fields.map((field) => `  ${field.name}: ${make(field)},`).join('\n')
  return `export type ${one.Pascal} = ReturnType<typeof use${many.Pascal}>['${many.name}'][number]

export const EMPTY_${one.SCREAMING} = {
${each(({ type }) => KINDS[type].initial)}
}

type ${one.Pascal}Draft = typeof EMPTY_${one.SCREAMING}

export const draftOf${one.Pascal} = (${one.name}: ${one.Pascal}): ${one.Pascal}Draft => ({
${each(({ type, name, optional }) => KINDS[type].toDraft(`${one.name}.${name}`, optional))}
})
${needsInput(m) ? inputText(m) : ''}`
}

const problemsText = (m) => {
  const checks = checkedFields(m).map(
    ({ name, type, optional, errors }) =>
      `  ...(${KINDS[type].wrong(`draft.${name}`, optional)} ? [{ field: '${name}', message: t('${m.many.name}.${errors[0][0]}') }] : []),`,
  )
  return checks.length === 0
    ? ''
    : `
export const problemsOf${m.one.Pascal} = (draft: ${m.one.Pascal}Draft, t: Translate) => [
${checks.join('\n')}
]
`
}

const fieldText = (
  { many },
  field,
) => `      <FormField {...form.field('${field.name}')} label={t('${many.name}.${field.name}Label')}>
        {(props) => ${KINDS[field.type].control(field)}}
      </FormField>`

const fieldsText = (m) => `
export function ${m.one.Pascal}Fields({ form }: { form: DraftState<${m.one.Pascal}Draft> }) {
  const { t } = useTranslation()
  return (
    <>
${m.fields.map((field) => fieldText(m, field)).join('\n')}
    </>
  )
}
`

export const fieldsFileText = (m) =>
  [importsText(m), helpersText(m), problemsText(m), fieldsText(m)].join('\n')
