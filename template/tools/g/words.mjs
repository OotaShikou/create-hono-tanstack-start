import { edit } from './code.mjs'

const FIXED = {
  ja: {
    add: '追加',
    adding: '追加しています…',
    cancel: 'やめる',
    edit: '編集',
    save: '保存',
    saving: '保存しています…',
    delete: '削除',
    deleteYes: '削除する',
    deleting: '削除しています…',
    deleteNo: 'やめる',
  },
  en: {
    add: 'Add',
    adding: 'Adding…',
    cancel: 'Cancel',
    edit: 'Edit',
    save: 'Save',
    saving: 'Saving…',
    delete: 'Delete',
    deleteYes: 'Delete',
    deleting: 'Deleting…',
    deleteNo: 'Cancel',
  },
}

const NAMED = {
  ja: ({ one, many }) => ({
    title: many.name,
    added: `${one.name} を追加しました`,
    saved: `${one.name} を保存しました`,
    deleteConfirm: `この ${one.name} を削除しますか？`,
    deleted: `${one.name} を削除しました`,
    empty: `まだ ${one.name} はありません`,
  }),
  en: ({ one, many }) => ({
    title: many.Pascal,
    added: `${one.Pascal} added`,
    saved: `${one.Pascal} saved`,
    deleteConfirm: `Delete this ${one.name}?`,
    deleted: `${one.Pascal} deleted`,
    empty: `No ${many.name} yet`,
  }),
}

const FIELD = {
  ja: {
    empty: (name) => `${name} を入力してください`,
    tooLong: (name) => `${name} は {{max}} 字までです`,
    invalid: (name) => `${name} は、整数で入力してください`,
  },
  en: {
    empty: (name) => `Enter ${name}`,
    tooLong: (name) => `${name} can be up to {{max}} characters`,
    invalid: (name) => `${name} must be a whole number`,
  },
}

const RPC = {
  ja: ({ one }) => ({
    notFound: `${one.name} が見つかりません`,
    fetch: `${one.name} 一覧の取得`,
    add: `${one.name} の追加`,
    update: `${one.name} の保存`,
    delete: `${one.name} の削除`,
  }),
  en: ({ one, many }) => ({
    notFound: `${one.Pascal} not found`,
    fetch: `Fetching the ${many.name}`,
    add: `Adding the ${one.name}`,
    update: `Saving the ${one.name}`,
    delete: `Deleting the ${one.name}`,
  }),
}

const LOCALES = ['ja', 'en']

const LOCALE_DIR = 'packages/i18n/src/locales'

const quoted = (value) => JSON.stringify(value)

const kindOf = (key, name) => {
  const rest = key.slice(name.length)
  return rest.slice(0, 1).toLowerCase() + rest.slice(1)
}

const fieldWords = (locale, { name, errors }) => [
  [`${name}Label`, name],
  ...errors.map(([key]) => [key, FIELD[locale][kindOf(key, name)](name)]),
]

const wordsText = (locale, m) => {
  const pairs = [
    ...Object.entries(NAMED[locale](m)),
    ...Object.entries(FIXED[locale]),
    ...m.fields.flatMap((field) => fieldWords(locale, field)),
  ]
  const lines = pairs.map(([key, value]) => `  ${key}: ${quoted(value)},`)
  return `export const ${m.many.name} = {\n${lines.join('\n')}\n} as const\n`
}

const sectionEdits = (locale, { many }) => {
  const index = `${LOCALE_DIR}/${locale}/index.ts`
  return [
    edit(
      index,
      "import { … } from './…'",
      /^import \{ \w+ \} from '\.\/\w+'$/gm,
      `\nimport { ${many.name} } from './${many.name}'`,
    ),
    edit(index, 'the last section name in the object', /^ {2}\w+,$/gm, `\n  ${many.name},`),
  ]
}

const rpcEdits = (locale, { one, many }) => {
  const path = `${LOCALE_DIR}/${locale}/rpc.ts`
  const words = RPC[locale]({ one, many })
  const actions = [
    [`fetch${many.Pascal}`, words.fetch],
    [`add${one.Pascal}`, words.add],
    [`update${one.Pascal}`, words.update],
    [`delete${one.Pascal}`, words.delete],
  ]
  return [
    edit(
      path,
      'actions: {',
      /(?=^ {2}actions: \{)/gm,
      `  ${one.name}NotFound: ${quoted(words.notFound)},\n`,
    ),
    edit(
      path,
      '},\n} as const',
      /(?=^ {2}\},\n\} as const)/gm,
      actions.map(([key, value]) => `    ${key}: ${quoted(value)},\n`).join(''),
    ),
  ]
}

export const wordFiles = (m) =>
  LOCALES.map((locale) => ({
    path: `${LOCALE_DIR}/${locale}/${m.many.name}.ts`,
    text: wordsText(locale, m),
  }))

export const wordEdits = (m) =>
  LOCALES.flatMap((locale) => [...sectionEdits(locale, m), ...rpcEdits(locale, m)])
