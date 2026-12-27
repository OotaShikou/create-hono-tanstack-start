import { edit } from '../code.mjs'

const SPEC_DIR = 'e2e/web'

const TEXTUAL = {
  put: (target, id, value) => `await ${target}.getByTestId('${id}').fill('${value}')`,
  see: (row, _id, value) => `await expect(${row}).toContainText('${value}')`,
}

const KINDS = {
  string: { ...TEXTUAL, value: ({ name }, round) => `${name} ${round}` },
  text: { ...TEXTUAL, value: ({ name }, round) => `${name} ${round}` },
  integer: { ...TEXTUAL, value: (_field, round) => String(2 + round) },
  date: { ...TEXTUAL, value: (_field, round) => `2026-01-0${round}` },
  boolean: {
    value: (_field, round) => round === 1,
    put: (target, id) => `await ${target}.getByTestId('${id}').click()`,
    see: (row, id, value) =>
      `await expect(${row}.getByTestId('${id}')).${value ? '' : 'not.'}toBeChecked()`,
  },
}

const specText = ({ one, many, fields }, say) => {
  const page = many.kebab
  const optional = fields.filter((field) => field.optional)
  const required = fields.filter((field) => !field.optional)
  const [first] = required
  const kind = (field) => KINDS[field.type]
  const rowId = (field) => `${page}-row-${field.kebab}`
  const put = (target, scope, field, round) =>
    kind(field).put(
      target,
      `${page}-${scope}-field-${field.kebab}`,
      kind(field).value(field, round),
    )
  const see = (field, round) =>
    kind(field).see(
      field.optional ? `row.getByTestId('${rowId(field)}')` : 'row',
      rowId(field),
      kind(field).value(field, round),
    )
  const gone = (field) => `await expect(row.getByTestId('${rowId(field)}')).toHaveCount(0)`
  const clear = (field) => TEXTUAL.put('row', `${page}-edit-field-${field.kebab}`, '')
  const lines = (list, make) => list.map((field) => `  ${make(field)}`)
  const change = (inside) => [
    `  await row.getByTestId('${page}-edit').click()`,
    ...inside,
    `  await row.getByTestId('${page}-edit-save').click()`,
  ]
  const steps = [
    ...lines(required, (field) => put('page', 'add', field, 1)),
    `  await page.getByTestId('${page}-add').click()`,
    `  const row = page.getByTestId('${page}-row')`,
    ...lines(required, (field) => see(field, 1)),
    ...lines(optional, gone),
    '',
    ...change([
      `  ${put('row', 'edit', first, 2)}`,
      ...lines(optional, (field) => put('row', 'edit', field, 1)),
    ]),
    `  ${see(first, 2)}`,
    ...lines(optional, (field) => see(field, 1)),
    ...(optional.length === 0
      ? []
      : ['', ...change(lines(optional, clear)), ...lines(optional, gone)]),
  ]
  return `import { expect, test } from '@playwright/test'
import { signUp } from './shared'

test('${say('genSpecName', { name: one.name })}', async ({ page }) => {
  await signUp(page)
  await page.goto('/${page}')
  await expect(page.getByTestId('${page}-empty')).toBeVisible()

${steps.join('\n')}

  await row.getByTestId('${page}-delete').click()
  await row.getByTestId('${page}-delete-yes').click()
  await expect(row).toBeHidden()
  await expect(page.getByTestId('${page}-empty')).toBeVisible()
})
`
}

export const e2eFiles = (m, say) => [
  { path: `${SPEC_DIR}/${m.many.kebab}.spec.ts`, text: specText(m, say) },
]

export const e2eEdits = ({ many }) => [
  edit(
    `${SPEC_DIR}/guard.spec.ts`,
    '})',
    /(?=\n\}\)\n$)/g,
    `\n  expect((await request.get(\`\${API}/api/${many.kebab}\`)).status()).toBe(401)`,
  ),
]
