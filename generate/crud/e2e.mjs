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
  boolean: {
    value: (_field, round) => round === 1,
    put: (target, id) => `await ${target}.getByTestId('${id}').click()`,
    see: (row, id, value) =>
      `await expect(${row}.getByTestId('${id}')).${value ? '' : 'not.'}toBeChecked()`,
  },
}

const specText = ({ one, many, fields }, say) => {
  const [first] = fields
  const page = many.kebab
  const put = (target, scope, field, round) =>
    KINDS[field.type].put(
      target,
      `${page}-${scope}-field-${field.kebab}`,
      KINDS[field.type].value(field, round),
    )
  const see = (field, round) =>
    KINDS[field.type].see(
      'row',
      `${page}-row-${field.kebab}`,
      KINDS[field.type].value(field, round),
    )
  const lines = (make) => fields.map((field) => `  ${make(field)}`).join('\n')
  return `import { expect, test } from '@playwright/test'
import { signUp } from './shared'

test('${say('genSpecName', { name: one.name })}', async ({ page }) => {
  await signUp(page)
  await page.goto('/${page}')
  await expect(page.getByTestId('${page}-empty')).toBeVisible()

${lines((field) => put('page', 'add', field, 1))}
  await page.getByTestId('${page}-add').click()
  const row = page.getByTestId('${page}-row')
${lines((field) => see(field, 1))}

  await row.getByTestId('${page}-edit').click()
  ${put('row', 'edit', first, 2)}
  await row.getByTestId('${page}-edit-save').click()
  ${see(first, 2)}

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
