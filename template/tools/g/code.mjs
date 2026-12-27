import { join } from 'node:path'

export const ROOT = join(import.meta.dirname, '..', '..')

export const importFrom = (names, from) =>
  names.length > 0 ? `import { ${names.join(', ')} } from '${from}'\n` : ''

export const accessOf = (kebab) => (/^[a-z0-9]+$/.test(kebab) ? `.${kebab}` : `['${kebab}']`)

export const edit = (path, find, after, text) => ({ path, find, after, text })
