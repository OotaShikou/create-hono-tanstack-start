import { readArgs } from '../args.mjs'

const OPTIONS = { figma: { type: 'string' } }

const FIGMA_URL = /^https?:\/\/[^\s<>]+$/

const DB_LABELS = { postgres: 'PostgreSQL', sqlite: 'SQLite' }

const fenced = (text) => {
  const longest = Math.max(0, ...(text.match(/`+/g) ?? []).map((run) => run.length))
  const fence = '`'.repeat(Math.max(3, longest + 1))
  return `${fence}\n${text}\n${fence}`
}

const make = (args, { say, appSay, db, deploy, login, mobile }) => {
  const parsed = readArgs(args, OPTIONS)
  if (parsed === null) return { problem: say('genPlanBadArgs') }
  const { positionals, values } = parsed
  const [build = ''] = positionals
  if (positionals.length !== 1 || build.trim() === '') return { problem: say('genPlanNeedsText') }
  const { figma } = values
  if (figma !== undefined && !FIGMA_URL.test(figma))
    return { problem: say('genPlanBadFigma', { value: figma }) }
  const deploys = { cloudflare: 'Cloudflare', aws: 'AWS', node: appSay('deployNodeLabel') }
  const logins = { own: appSay('planLoginOwn'), platform: appSay('planLoginPlatform') }
  const unknown = appSay('planUnknown')
  return {
    files: [
      {
        path: 'docs/plan.md',
        text: appSay('planTemplate', {
          build: fenced(build.trim()),
          design: figma === undefined ? appSay('planDesignNone') : `<${figma}>`,
          deploy: deploys[deploy] ?? unknown,
          db: DB_LABELS[db] ?? unknown,
          mobile: appSay(mobile ? 'choiceMobileYes' : 'choiceMobileNo'),
          login: logins[login] ?? unknown,
        }),
      },
    ],
    edits: [],
    scripts: [],
    next: [say('genNext'), `  1. ${say('genPlanNext1')}`, `  2. ${say('genPlanNext2')}`],
  }
}

export const plan = { make }
