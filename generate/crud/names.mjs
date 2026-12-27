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

const limitsOf = (owner, { name, type, optional, SCREAMING }) => {
  const prefix = `${owner}_${SCREAMING}`
  if (Object.hasOwn(SIZES, type))
    return {
      consts: [[`${prefix}_MAX`, SIZES[type]]],
      errors: [
        ...(optional ? [] : [[`${name}Empty`, `${prefix}_EMPTY`]]),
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
  const [name = '', written = '', ...rest] = spec.split(':')
  const optional = written.endsWith('?')
  const type = optional ? written.slice(0, -1) : written
  const cases = casesOf(name)
  const column = cases.snake === name ? '' : `'${cases.snake}'`
  const shaped = type !== '' && rest.length === 0
  const limits = limitsOf(owner, { ...cases, type, optional })
  return { ...cases, type, optional, spec, column, shaped, ...limits }
}

const fieldProblem = ({ spec, name, type, optional, shaped }, before, say) => {
  if (!shaped) return say('genBadShape', { spec })
  if (!SHAPE.test(name) || RESERVED.includes(name) || TAKEN_FIELDS.includes(name))
    return say('genTakenField', { name })
  if (!TYPES.includes(type)) return say('genBadType', { type })
  if (optional && type === 'boolean') return say('genOptionalBoolean', { name })
  if (before.some((field) => field.name === name)) return say('genTwiceField', { name })
  return null
}

const problemOf = ({ name, plural, fields }, say) => {
  if (!SHAPE.test(name)) return say('genBadName')
  if (!SHAPE.test(plural) || plural === name) return say('genBadPlural', { plural })
  if ([name, plural].some((word) => RESERVED.includes(word)) || TAKEN_NAMES.includes(name))
    return say('genTakenName', { name })
  if (fields.length === 0) return say('genNoFields')
  const problems = fields.map((field, at) => fieldProblem(field, fields.slice(0, at), say))
  if (fields.every(({ optional }) => optional)) problems.push(say('genAllOptional'))
  return problems.find(Boolean) ?? null
}

const OPTIONS = { plural: { type: 'string' }, 'no-migrate': { type: 'boolean' } }

const readArgs = (args) => {
  try {
    return parseArgs({ args, allowPositionals: true, options: OPTIONS })
  } catch {
    return null
  }
}

export const parse = (args, say) => {
  const parsed = readArgs(args)
  if (parsed === null) return { problem: say('genBadArgs') }
  const [name = '', ...specs] = parsed.positionals
  const plural = parsed.values.plural ?? pluralOf(name)
  const one = casesOf(name)
  const fields = specs.map((spec) => fieldOf(spec, one.SCREAMING))
  const problem = problemOf({ name, plural, fields }, say)
  if (problem) return { problem }
  return {
    model: {
      one,
      many: casesOf(plural),
      fields,
      consts: fields.flatMap((field) => field.consts),
      errors: fields.flatMap((field) => field.errors),
      errorsName: `${one.SCREAMING}_ERRORS`,
      migrate: !parsed.values['no-migrate'],
    },
  }
}
