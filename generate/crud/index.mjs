import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { apiEdits, apiFiles } from './api.mjs'
import { e2eEdits, e2eFiles } from './e2e.mjs'
import { parse } from './names.mjs'
import { rpcEdits, rpcFiles } from './rpc.mjs'
import { webFiles } from './web.mjs'
import { wordEdits, wordFiles } from './words.mjs'

const plan = (args, { say, db, root }) => {
  const { problem, model } = parse(args, say)
  if (problem) return { problem }
  const { many } = model
  return {
    files: [
      ...apiFiles(model, db),
      ...rpcFiles(model),
      ...wordFiles(model),
      ...webFiles(model),
      ...e2eFiles(model, say),
    ],
    edits: [...apiEdits(model), ...rpcEdits(model), ...wordEdits(model), ...e2eEdits(model)],
    scripts: ['db:generate', 'routes'],
    next: [
      say('genNext'),
      say('genNextOpen', { page: many.kebab }),
      say('genNextText', { name: many.name }),
      say('genNextNav'),
      ...(existsSync(join(root, 'apps', 'mobile')) ? [say('genNextMobile')] : []),
    ],
  }
}

export const crud = { plan }
