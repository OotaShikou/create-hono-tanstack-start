import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { apiEdits, apiFiles } from './api.mjs'
import { e2eEdits, e2eFiles } from './e2e.mjs'
import { parse } from './names.mjs'
import { rpcEdits, rpcFiles } from './rpc.mjs'
import { webFiles } from './web.mjs'
import { wordEdits, wordFiles } from './words.mjs'

const make = (args, { say, appSay, db, login, mobile, root }) => {
  if (login !== 'own') return { problem: say('genNoOwnLogin') }
  if (db === undefined) return { problem: say('genUnknownDb') }
  const { problem, model } = parse(args, say)
  if (problem) return { problem }
  const { many, migrate } = model
  const hasHeader = existsSync(join(root, 'apps', 'web', 'src', 'components', 'app-header.tsx'))
  const steps = [
    ...(migrate ? [] : [say('genNextMigrate', { name: many.name })]),
    say('genNextOpen', { page: many.kebab }),
    say('genNextText', { name: many.name }),
    say(hasHeader ? 'genNextNav' : 'genNextOwnNav'),
    ...(mobile ? [say('genNextMobile')] : []),
  ]
  return {
    files: [
      ...apiFiles(model, db),
      ...rpcFiles(model),
      ...wordFiles(model),
      ...webFiles(model),
      ...e2eFiles(model, appSay),
    ],
    edits: [...apiEdits(model), ...rpcEdits(model), ...wordEdits(model), ...e2eEdits(model)],
    scripts: migrate ? ['db:generate', 'routes'] : ['routes'],
    next: [say('genNext'), ...steps.map((step, at) => `  ${at + 1}. ${step}`)],
  }
}

export const crud = { make }
