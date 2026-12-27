import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { MESSAGES, format, languageOfArgv, withoutLanguage } from '../language.mjs'
import { API_SRC, appOf } from './app.mjs'
import { apply } from './apply.mjs'
import { crud } from './crud/index.mjs'
import { plan } from './plan/index.mjs'

const GENERATORS = { crud, plan }

const sayIn = (lang) => (key, params) => format(MESSAGES[lang][key], params)

const appLanguageOf = (root) => {
  try {
    const { scripts } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
    return languageOfArgv(scripts.g.split(' '))
  } catch {
    return undefined
  }
}

export const generate = (argv, lang) => {
  const say = sayIn(lang)
  const [name, ...args] = withoutLanguage(argv)
  const generator = GENERATORS[name]
  if (generator === undefined) {
    console.log(say('genUsage'))
    return name === undefined ? 0 : 1
  }
  const root = process.cwd()
  if (!existsSync(join(root, API_SRC, 'limits.ts'))) {
    console.error(say('genNeedsApp', { dir: root }))
    return 1
  }
  const appSay = sayIn(appLanguageOf(root) ?? lang)
  const made = generator.make(args, { say, appSay, root, ...appOf(root) })
  if (made.problem === undefined) return apply(made, { say, root })
  console.error(made.problem)
  return 1
}
