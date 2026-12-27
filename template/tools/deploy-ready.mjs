import { spawnSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import process from 'node:process'

const STEPS_DIR = join(import.meta.dirname, 'deploy-ready')
const GITHUB_REMOTE = /github\.com[:/]/
const PROJECT = 'my-app'
const INDENT = '       '
const KINDS = { secret: 'Secrets', variable: 'Variables' }
const MARKS = { done: '済み', todo: 'まだ', unknown: '未確認' }
const HEADING = '公開までに、人がすること'
const BY_HUMAN = '人がする'
const BY_AI = 'AI でもできる'
const BY_AI_ON_OK = 'AI でもできる（持ち主がよいと言ったら）'
const MISSING = '足りない'
const SETTINGS = '登録する場所: GitHub のリポジトリの Settings → Secrets and variables → Actions'
const UNCHECKED =
  '登録の有無は、確かめられませんでした（gh が使えないか、リポジトリが GitHub にありません）'
const NO_ROUTE =
  'この公開先には、GitHub から公開する道がありません。公開のしかたは README.md の公開の節にあります'
const REPOSITORY = {
  label: 'GitHub のリポジトリ（origin）',
  command: `gh repo create ${PROJECT} --private --source . --push`,
  asksOwner: true,
  how: '持ち主のアカウントにリポジトリを足す操作なので、先に、名前と、非公開でよいかを確かめます（README.md の「GitHub に上げる」）',
}
const GITHUB_CLI = {
  label: 'gh コマンド（GitHub の CLI）が使える',
  how: 'gh を入れて、gh auth login でログインします。登録の有無を確かめるのに使います（README.md の「GitHub に上げる」）',
}

const gh = (...args) => spawnSync('gh', args, { encoding: 'utf8' })

const hasRepository = () => {
  const { status, stdout } = spawnSync('git', ['remote', 'get-url', 'origin'], { encoding: 'utf8' })
  return status === 0 && GITHUB_REMOTE.test(stdout)
}

const namesOf = (kind) => {
  const { status, stdout } = gh(kind, 'list', '--json', 'name')
  return status === 0 ? new Set(JSON.parse(stdout).map(({ name }) => name)) : null
}

const entriesOf = () =>
  existsSync(STEPS_DIR)
    ? readdirSync(STEPS_DIR)
        .filter((file) => file.endsWith('.json'))
        .sort()
        .flatMap((file) => JSON.parse(readFileSync(join(STEPS_DIR, file), 'utf8')))
    : []

const own = (item, ok) => ({ ...item, names: [], missing: [], state: ok ? 'done' : 'todo' })

const judged = (step, registered) => {
  const known = registered[step.kind]
  if (!known) return { ...step, state: 'unknown' }
  const missing = step.names.filter((name) => !known.has(name))
  return { ...step, state: missing.length === 0 ? 'done' : 'todo', missing }
}

const detailsOf = ({ command, asksOwner, how, missing, names }) => [
  ...(missing.length < names.length ? [`${MISSING}: ${missing.join(', ')}`] : []),
  ...(command ? [`${asksOwner ? BY_AI_ON_OK : BY_AI}: ${command}`, how] : [`${BY_HUMAN}: ${how}`]),
]

const linesOf = (step) => {
  const { state, label, kind, names } = step
  const where = names.length > 0 ? ` (${KINDS[kind]}: ${names.join(', ')})` : ''
  const head = `[${MARKS[state]}] ${label}${where}`
  return state === 'todo' ? [head, ...detailsOf(step).map((line) => `${INDENT}${line}`)] : [head]
}

const report = (items, notes) => {
  const done = items.filter(({ state }) => state === 'done').length
  const lines = [
    HEADING,
    `${MARKS.done} ${done} / ${MARKS.todo} ${items.length - done}`,
    '',
    ...items.flatMap(linesOf),
  ]
  if (items.some(({ state }) => state === 'unknown')) lines.push('', UNCHECKED)
  if (items.some(({ state, names }) => state !== 'done' && names.length > 0))
    lines.push('', SETTINGS)
  lines.push(...notes.flatMap((note) => ['', note]))
  process.stdout.write(`${lines.join('\n')}\n`)
  process.exitCode = done === items.length ? 0 : 1
}

const checked = (steps) => {
  const loggedIn = gh('auth', 'status').status === 0
  const registered = loggedIn ? { secret: namesOf('secret'), variable: namesOf('variable') } : {}
  return [
    own(REPOSITORY, hasRepository()),
    own(GITHUB_CLI, loggedIn),
    ...steps.map((step) => judged(step, registered)),
  ]
}

const entries = entriesOf()
const steps = entries.filter(({ note }) => note === undefined)
const notes = entries.flatMap(({ note }) => (note === undefined ? [] : [note]))
if (steps.length === 0) process.stdout.write(`${NO_ROUTE}\n`)
else report(checked(steps), notes)
