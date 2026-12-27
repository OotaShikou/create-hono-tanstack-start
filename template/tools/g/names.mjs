import { parseArgs } from 'node:util'

const TYPES = ['string', 'text', 'integer', 'boolean']

const SIZES = { string: 200, text: 5000 }

const INTEGER_RANGE = ['-2_147_483_648', '2_147_483_647']

const SHAPE = /^[a-z][a-zA-Z0-9]*$/

const RESERVED = `async await break case catch class const continue debugger default delete do else
enum export extends false finally for function if implements import in instanceof interface let new
null package private protected public return static super switch this throw true try typeof var void
while with yield`.split(/\s+/)

const TAKEN_NAMES = ['user', 'session', 'account', 'verification', 'rateLimit']

const TAKEN_FIELDS = ['id', 'createdBy', 'createdAt']

const casesOf = (name) => {
  const words = name.split(/(?=[A-Z])/).map((word) => word.toLowerCase())
  return {
    name,
    Pascal: name.slice(0, 1).toUpperCase() + name.slice(1),
    snake: words.join('_'),
    kebab: words.join('-'),
    SCREAMING: words.join('_').toUpperCase(),
  }
}

const pluralOf = (name) => {
  if (/[^aeiou]y$/.test(name)) return `${name.slice(0, -1)}ies`
  return /(s|x|ch|sh)$/.test(name) ? `${name}es` : `${name}s`
}

const limitsOf = (owner, { name, type, SCREAMING }) => {
  const prefix = `${owner}_${SCREAMING}`
  if (Object.hasOwn(SIZES, type))
    return {
      consts: [[`${prefix}_MAX`, SIZES[type]]],
      errors: [
        [`${name}Empty`, `${prefix}_EMPTY`],
        [`${name}TooLong`, `${prefix}_TOO_LONG`],
      ],
    }
  if (type === 'integer')
    return {
      consts: [
        [`${prefix}_MIN`, INTEGER_RANGE[0]],
        [`${prefix}_MAX`, INTEGER_RANGE[1]],
      ],
      errors: [[`${name}Invalid`, `${prefix}_INVALID`]],
    }
  return { consts: [], errors: [] }
}

const fieldOf = (spec, owner) => {
  const [name = '', type = '', ...rest] = spec.split(':')
  const cases = casesOf(name)
  const column = cases.snake === name ? '' : `'${cases.snake}'`
  const shaped = type !== '' && rest.length === 0
  return { ...cases, type, spec, column, shaped, ...limitsOf(owner, { ...cases, type }) }
}

const fieldProblem = ({ spec, name, type, shaped }, before) => {
  if (!shaped) return `${spec} は、<名前>:<型> の形ではありません`
  if (!SHAPE.test(name) || RESERVED.includes(name) || TAKEN_FIELDS.includes(name))
    return `${name} は、項目の名前に使えません（予約語か、もう列がある id・createdBy・createdAt です）`
  if (!TYPES.includes(type))
    return `${type} は知らない型です。string・text・integer・boolean のどれかにしてください`
  if (before.some((field) => field.name === name)) return `項目 ${name} が 2 回あります`
  return null
}

const problemOf = ({ name, plural, fields }) => {
  if (!SHAPE.test(name))
    return '名前は、小文字ではじまる英数字の camelCase にしてください（post・blogPost）'
  if (!SHAPE.test(plural) || plural === name)
    return `複数形 ${plural} は、単数形と違う、小文字ではじまる英数字にしてください（--plural で渡せます）`
  if ([name, plural].some((word) => RESERVED.includes(word)) || TAKEN_NAMES.includes(name))
    return `${name} は、名前に使えません（予約語か、すでにある表の名前です）`
  if (fields.length === 0)
    return '項目を 1 つ以上、<名前>:<型> の形で渡してください（title:string）'
  return fields.map((field, at) => fieldProblem(field, fields.slice(0, at))).find(Boolean) ?? null
}

const readArgs = (args) => {
  try {
    return parseArgs({ args, allowPositionals: true, options: { plural: { type: 'string' } } })
  } catch {
    return null
  }
}

export const parse = (args) => {
  const parsed = readArgs(args)
  if (parsed === null)
    return { problem: '引数の形が違います。使えるオプションは --plural <複数形> だけです' }
  const [name = '', ...specs] = parsed.positionals
  const plural = parsed.values.plural ?? pluralOf(name)
  const one = casesOf(name)
  const fields = specs.map((spec) => fieldOf(spec, one.SCREAMING))
  const problem = problemOf({ name, plural, fields })
  if (problem) return { problem }
  return {
    model: {
      one,
      many: casesOf(plural),
      fields,
      consts: fields.flatMap((field) => field.consts),
      errors: fields.flatMap((field) => field.errors),
      errorsName: `${one.SCREAMING}_ERRORS`,
    },
  }
}
