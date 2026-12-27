import { parseArgs } from 'node:util'

export const readArgs = (args, options) => {
  try {
    return parseArgs({ args, allowPositionals: true, options })
  } catch {
    return null
  }
}
